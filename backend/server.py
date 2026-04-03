from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'insuregig-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 1 week

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str
    city: str
    platform: str
    average_income: float

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: str
    phone: str
    role: str = "worker"  # worker or admin
    city: str
    platform: str
    average_income: float
    created_at: str

class PolicyCreate(BaseModel):
    plan_name: str
    premium: float
    coverage: float

class Policy(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    plan_name: str
    premium: float
    coverage: float
    status: str = "active"  # active, expired, inactive
    start_date: str
    end_date: str
    created_at: str

class DisruptionCreate(BaseModel):
    city: str
    type: str  # rain, heat, pollution, curfew, zone_closure
    severity: str  # low, medium, high

class Disruption(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    city: str
    type: str
    severity: str
    status: str = "inactive"  # active, inactive
    created_at: str
    activated_at: Optional[str] = None

class Claim(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    policy_id: str
    disruption_id: str
    amount: float
    status: str = "approved"  # approved, rejected, pending
    created_at: str
    payout_date: Optional[str] = None

class FraudAlert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    claim_id: str
    user_id: str
    reason: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: User

# ==================== AUTH UTILITIES ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ==================== RISK ASSESSMENT (MOCK) ====================

def calculate_city_risk(city: str) -> float:
    """Mock city risk calculation"""
    risk_map = {
        "mumbai": 1.5,
        "delhi": 1.3,
        "bangalore": 1.1,
        "hyderabad": 1.4,
        "chennai": 1.2,
        "pune": 1.2,
        "kolkata": 1.4,
    }
    return risk_map.get(city.lower(), 1.0)

def calculate_premium(base_coverage: float, city: str) -> float:
    """Mock premium calculation based on coverage and city risk"""
    risk_multiplier = calculate_city_risk(city)
    if base_coverage == 500:
        return round(20 * risk_multiplier, 2)
    elif base_coverage == 1000:
        return round(35 * risk_multiplier, 2)
    elif base_coverage == 1500:
        return round(63 * risk_multiplier, 2)
    return round((base_coverage / 25) * risk_multiplier, 2)

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_pwd = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "phone": user_data.phone,
        "password_hash": hashed_pwd,
        "role": "worker",
        "city": user_data.city,
        "platform": user_data.platform,
        "average_income": user_data.average_income,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create token
    access_token = create_access_token(data={"sub": user_id})
    
    user = User(**{k: v for k, v in user_doc.items() if k != "password_hash"})
    return TokenResponse(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token(data={"sub": user["id"]})
    user_obj = User(**{k: v for k, v in user.items() if k != "password_hash"})
    return TokenResponse(access_token=access_token, token_type="bearer", user=user_obj)

# ==================== USER ROUTES ====================

@api_router.get("/users/me", response_model=User)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.put("/users/me", response_model=User)
async def update_profile(update_data: dict, current_user: User = Depends(get_current_user)):
    allowed_fields = ["name", "phone", "city", "platform", "average_income"]
    update_dict = {k: v for k, v in update_data.items() if k in allowed_fields}
    
    if update_dict:
        await db.users.update_one({"id": current_user.id}, {"$set": update_dict})
    
    updated_user = await db.users.find_one({"id": current_user.id}, {"_id": 0, "password_hash": 0})
    return User(**updated_user)

@api_router.get("/users", response_model=List[User])
async def get_all_users(admin: User = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [User(**u) for u in users]

# ==================== POLICY ROUTES ====================

@api_router.get("/policies/plans")
async def get_policy_plans(current_user: User = Depends(get_current_user)):
    """Get available policy plans with dynamic pricing"""
    plans = [
        {"name": "Basic", "coverage": 500, "duration_days": 7, "base_premium": 20},
        {"name": "Standard", "coverage": 1000, "duration_days": 7, "base_premium": 35},
        {"name": "Premium", "coverage": 1500, "duration_days": 7, "base_premium": 63}
    ]
    
    for plan in plans:
        plan["premium"] = calculate_premium(plan["coverage"], current_user.city)
        plan["risk_multiplier"] = calculate_city_risk(current_user.city)
    
    return plans

@api_router.post("/risk/calculate")
async def calculate_risk_adjustments(plan_data: dict, current_user: User = Depends(get_current_user)):
    """Calculate risk adjustments for a selected plan"""
    base_premium = plan_data.get("base_premium", 0)
    city = current_user.city
    risk_multiplier = calculate_city_risk(city)
    
    adjustments = []
    total_adjustment = 0
    
    # Mock risk adjustments based on city
    if city.lower() == "mumbai":
        rain_adj = {"type": "Heavy Rain Alert", "amount": 10, "reason": "High rainfall zone"}
        adjustments.append(rain_adj)
        total_adjustment += 10
    
    if city.lower() in ["delhi", "kolkata"]:
        aqi_adj = {"type": "Poor AQI", "amount": 5, "reason": "Air quality concerns"}
        adjustments.append(aqi_adj)
        total_adjustment += 5
    
    if city.lower() in ["bangalore", "pune"]:
        discount = {"type": "Safe Zone Discount", "amount": -2, "reason": "Low risk area"}
        adjustments.append(discount)
        total_adjustment -= 2
    
    if city.lower() in ["hyderabad", "chennai"]:
        heat_adj = {"type": "Extreme Heat Risk", "amount": 8, "reason": "High temperature zone"}
        adjustments.append(heat_adj)
        total_adjustment += 8
    
    final_premium = base_premium + total_adjustment
    
    return {
        "base_premium": base_premium,
        "adjustments": adjustments,
        "total_adjustment": total_adjustment,
        "final_premium": final_premium,
        "city": city,
        "risk_multiplier": risk_multiplier
    }

@api_router.post("/policies", response_model=Policy)
async def create_policy(policy_data: PolicyCreate, current_user: User = Depends(get_current_user)):
    # Check if user already has an active policy
    existing_policy = await db.policies.find_one({
        "user_id": current_user.id,
        "status": "active"
    }, {"_id": 0})
    
    if existing_policy:
        raise HTTPException(status_code=400, detail="You already have an active policy")
    
    policy_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    end_date = now + timedelta(days=7)
    
    policy_doc = {
        "id": policy_id,
        "user_id": current_user.id,
        "plan_name": policy_data.plan_name,
        "premium": policy_data.premium,
        "coverage": policy_data.coverage,
        "status": "active",
        "start_date": now.isoformat(),
        "end_date": end_date.isoformat(),
        "created_at": now.isoformat()
    }
    
    await db.policies.insert_one(policy_doc)
    return Policy(**policy_doc)

@api_router.get("/policies/me", response_model=List[Policy])
async def get_my_policies(current_user: User = Depends(get_current_user)):
    policies = await db.policies.find({"user_id": current_user.id}, {"_id": 0}).to_list(100)
    return [Policy(**p) for p in policies]

@api_router.get("/policies", response_model=List[Policy])
async def get_all_policies(admin: User = Depends(get_admin_user)):
    policies = await db.policies.find({}, {"_id": 0}).to_list(1000)
    return [Policy(**p) for p in policies]

# ==================== DISRUPTION ROUTES ====================

@api_router.post("/disruptions", response_model=Disruption)
async def create_disruption(disruption_data: DisruptionCreate, admin: User = Depends(get_admin_user)):
    disruption_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    disruption_doc = {
        "id": disruption_id,
        "city": disruption_data.city,
        "type": disruption_data.type,
        "severity": disruption_data.severity,
        "status": "inactive",
        "created_at": now.isoformat(),
        "activated_at": None
    }
    
    await db.disruptions.insert_one(disruption_doc)
    return Disruption(**disruption_doc)

@api_router.put("/disruptions/{disruption_id}/activate")
async def activate_disruption(disruption_id: str, admin: User = Depends(get_admin_user)):
    disruption = await db.disruptions.find_one({"id": disruption_id}, {"_id": 0})
    if not disruption:
        raise HTTPException(status_code=404, detail="Disruption not found")
    
    now = datetime.now(timezone.utc)
    await db.disruptions.update_one(
        {"id": disruption_id},
        {"$set": {"status": "active", "activated_at": now.isoformat()}}
    )
    
    # Auto-trigger claims for eligible users
    await trigger_claims_for_disruption(disruption_id, disruption["city"])
    
    updated_disruption = await db.disruptions.find_one({"id": disruption_id}, {"_id": 0})
    return Disruption(**updated_disruption)

@api_router.put("/disruptions/{disruption_id}/deactivate")
async def deactivate_disruption(disruption_id: str, admin: User = Depends(get_admin_user)):
    await db.disruptions.update_one(
        {"id": disruption_id},
        {"$set": {"status": "inactive"}}
    )
    disruption = await db.disruptions.find_one({"id": disruption_id}, {"_id": 0})
    return Disruption(**disruption)

@api_router.get("/disruptions", response_model=List[Disruption])
async def get_all_disruptions(current_user: User = Depends(get_current_user)):
    disruptions = await db.disruptions.find({}, {"_id": 0}).to_list(1000)
    return [Disruption(**d) for d in disruptions]

# ==================== CLAIM ROUTES ====================

async def trigger_claims_for_disruption(disruption_id: str, city: str):
    """Auto-trigger claims for eligible users"""
    # Find users with active policies in the affected city
    users = await db.users.find({"city": city}, {"_id": 0}).to_list(1000)
    
    for user in users:
        # Check for active policy
        policy = await db.policies.find_one({
            "user_id": user["id"],
            "status": "active"
        }, {"_id": 0})
        
        if not policy:
            # Fraud alert: No active policy
            fraud_id = str(uuid.uuid4())
            await db.fraud_alerts.insert_one({
                "id": fraud_id,
                "claim_id": "N/A",
                "user_id": user["id"],
                "reason": "No active policy found for user",
                "created_at": datetime.now(timezone.utc).isoformat()
            })
            continue
        
        # Check for duplicate claims
        existing_claim = await db.claims.find_one({
            "user_id": user["id"],
            "disruption_id": disruption_id
        }, {"_id": 0})
        
        if existing_claim:
            # Fraud alert: Duplicate claim
            fraud_id = str(uuid.uuid4())
            await db.fraud_alerts.insert_one({
                "id": fraud_id,
                "claim_id": existing_claim["id"],
                "user_id": user["id"],
                "reason": "Duplicate claim detected for same disruption",
                "created_at": datetime.now(timezone.utc).isoformat()
            })
            continue
        
        # Create claim
        claim_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        claim_doc = {
            "id": claim_id,
            "user_id": user["id"],
            "policy_id": policy["id"],
            "disruption_id": disruption_id,
            "amount": policy["coverage"],
            "status": "approved",
            "created_at": now.isoformat(),
            "payout_date": now.isoformat()
        }
        await db.claims.insert_one(claim_doc)

@api_router.get("/claims/me", response_model=List[Claim])
async def get_my_claims(current_user: User = Depends(get_current_user)):
    claims = await db.claims.find({"user_id": current_user.id}, {"_id": 0}).to_list(100)
    return [Claim(**c) for c in claims]

@api_router.get("/claims", response_model=List[Claim])
async def get_all_claims(admin: User = Depends(get_admin_user)):
    claims = await db.claims.find({}, {"_id": 0}).to_list(1000)
    return [Claim(**c) for c in claims]

# ==================== FRAUD ALERT ROUTES ====================

@api_router.get("/fraud-alerts", response_model=List[FraudAlert])
async def get_fraud_alerts(admin: User = Depends(get_admin_user)):
    alerts = await db.fraud_alerts.find({}, {"_id": 0}).to_list(1000)
    return [FraudAlert(**a) for a in alerts]

# ==================== DASHBOARD ROUTES ====================

@api_router.get("/dashboard/worker")
async def get_worker_dashboard(current_user: User = Depends(get_current_user)):
    # Get active policy
    policy = await db.policies.find_one({"user_id": current_user.id, "status": "active"}, {"_id": 0})
    
    # Get claims
    claims = await db.claims.find({"user_id": current_user.id}, {"_id": 0}).to_list(100)
    total_payout = sum(c["amount"] for c in claims if c["status"] == "approved")
    
    # Get active disruptions in user's city
    disruptions = await db.disruptions.find({
        "city": current_user.city,
        "status": "active"
    }, {"_id": 0}).to_list(10)
    
    return {
        "user": current_user.model_dump(),
        "active_policy": Policy(**policy) if policy else None,
        "total_claims": len(claims),
        "total_payout": total_payout,
        "active_disruptions": len(disruptions),
        "recent_claims": [Claim(**c) for c in claims[:5]]
    }

@api_router.get("/dashboard/admin")
async def get_admin_dashboard(admin: User = Depends(get_admin_user)):
    # Get counts
    total_users = await db.users.count_documents({"role": "worker"})
    total_policies = await db.policies.count_documents({})
    active_policies = await db.policies.count_documents({"status": "active"})
    total_disruptions = await db.disruptions.count_documents({})
    active_disruptions = await db.disruptions.count_documents({"status": "active"})
    total_claims = await db.claims.count_documents({})
    approved_claims = await db.claims.count_documents({"status": "approved"})
    fraud_alerts = await db.fraud_alerts.count_documents({})
    
    # Calculate total payout
    claims = await db.claims.find({"status": "approved"}, {"_id": 0}).to_list(1000)
    total_payout = sum(c["amount"] for c in claims)
    
    # Get recent activities
    recent_claims = await db.claims.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    recent_disruptions = await db.disruptions.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    
    return {
        "stats": {
            "total_users": total_users,
            "total_policies": total_policies,
            "active_policies": active_policies,
            "total_disruptions": total_disruptions,
            "active_disruptions": active_disruptions,
            "total_claims": total_claims,
            "approved_claims": approved_claims,
            "fraud_alerts": fraud_alerts,
            "total_payout": total_payout
        },
        "recent_claims": [Claim(**c) for c in recent_claims],
        "recent_disruptions": [Disruption(**d) for d in recent_disruptions]
    }

# ==================== SEED DATA ====================

@api_router.post("/seed-data")
async def seed_demo_data():
    """Seed demo data for testing"""
    # Check if data already exists
    existing_admin = await db.users.find_one({"email": "admin@insuregig.com"})
    if existing_admin:
        return {"message": "Demo data already exists"}
    
    # Create admin user
    admin_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": admin_id,
        "name": "Admin User",
        "email": "admin@insuregig.com",
        "phone": "+91-9999999999",
        "password_hash": hash_password("Admin@123"),
        "role": "admin",
        "city": "Mumbai",
        "platform": "N/A",
        "average_income": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Create worker user
    worker_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": worker_id,
        "name": "Rahul Kumar",
        "email": "worker@insuregig.com",
        "phone": "+91-9876543210",
        "password_hash": hash_password("Worker@123"),
        "role": "worker",
        "city": "Mumbai",
        "platform": "Swiggy",
        "average_income": 3500,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Create more sample workers
    sample_workers = [
        {"name": "Amit Singh", "email": "amit@test.com", "city": "Delhi", "platform": "Zomato", "income": 4000},
        {"name": "Priya Sharma", "email": "priya@test.com", "city": "Bangalore", "platform": "Zepto", "income": 3800},
        {"name": "Vijay Patel", "email": "vijay@test.com", "city": "Mumbai", "platform": "Swiggy", "income": 3200},
    ]
    
    for worker in sample_workers:
        wid = str(uuid.uuid4())
        await db.users.insert_one({
            "id": wid,
            "name": worker["name"],
            "email": worker["email"],
            "phone": "+91-9000000000",
            "password_hash": hash_password("Test@123"),
            "role": "worker",
            "city": worker["city"],
            "platform": worker["platform"],
            "average_income": worker["income"],
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Create sample policy for demo worker
    policy_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    await db.policies.insert_one({
        "id": policy_id,
        "user_id": worker_id,
        "plan_name": "Standard",
        "premium": 52.50,
        "coverage": 1000,
        "status": "active",
        "start_date": now.isoformat(),
        "end_date": (now + timedelta(days=7)).isoformat(),
        "created_at": now.isoformat()
    })
    
    # Create sample disruption
    disruption_id = str(uuid.uuid4())
    await db.disruptions.insert_one({
        "id": disruption_id,
        "city": "Mumbai",
        "type": "rain",
        "severity": "high",
        "status": "inactive",
        "created_at": now.isoformat(),
        "activated_at": None
    })
    
    # Create sample claim
    claim_id = str(uuid.uuid4())
    await db.claims.insert_one({
        "id": claim_id,
        "user_id": worker_id,
        "policy_id": policy_id,
        "disruption_id": disruption_id,
        "amount": 1000,
        "status": "approved",
        "created_at": now.isoformat(),
        "payout_date": now.isoformat()
    })
    
    return {
        "message": "Demo data seeded successfully",
        "admin": {"email": "admin@insuregig.com", "password": "Admin@123"},
        "worker": {"email": "worker@insuregig.com", "password": "Worker@123"}
    }

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
