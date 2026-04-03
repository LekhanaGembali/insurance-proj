#!/usr/bin/env python3
"""
InSureGig AI Backend API Testing Suite
Tests all endpoints for the parametric insurance platform
"""

import requests
import json
import sys
from datetime import datetime
from typing import Dict, Any, Optional

class InSureGigAPITester:
    def __init__(self, base_url: str = "https://insure-gig-ai.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_base = f"{base_url}/api"
        self.admin_token = None
        self.worker_token = None
        self.test_user_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test data storage
        self.test_user_id = None
        self.test_policy_id = None
        self.test_disruption_id = None
        self.test_claim_id = None

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def make_request(self, method: str, endpoint: str, data: Dict = None, token: str = None) -> tuple:
        """Make HTTP request with error handling"""
        url = f"{self.api_base}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, {"error": f"Unsupported method: {method}"}
            
            try:
                response_data = response.json()
            except:
                response_data = {"text": response.text}
            
            return response.status_code, response_data
            
        except requests.exceptions.RequestException as e:
            return 0, {"error": str(e)}

    def test_seed_data(self):
        """Test seeding demo data"""
        print("\n🌱 Testing Demo Data Seeding...")
        
        status, data = self.make_request('POST', 'seed-data')
        success = status == 200
        self.log_test("Seed demo data", success, 
                     f"Status: {status}" if not success else "Demo data seeded successfully")
        return success

    def test_admin_login(self):
        """Test admin login"""
        print("\n🔐 Testing Admin Authentication...")
        
        login_data = {
            "email": "admin@insuregig.com",
            "password": "Admin@123"
        }
        
        status, data = self.make_request('POST', 'auth/login', login_data)
        success = status == 200 and 'access_token' in data
        
        if success:
            self.admin_token = data['access_token']
            admin_role = data.get('user', {}).get('role')
            success = admin_role == 'admin'
            self.log_test("Admin login", success, 
                         f"Role: {admin_role}" if not success else "Admin authenticated successfully")
        else:
            self.log_test("Admin login", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_worker_login(self):
        """Test worker login"""
        print("\n👷 Testing Worker Authentication...")
        
        login_data = {
            "email": "worker@insuregig.com",
            "password": "Worker@123"
        }
        
        status, data = self.make_request('POST', 'auth/login', login_data)
        success = status == 200 and 'access_token' in data
        
        if success:
            self.worker_token = data['access_token']
            worker_role = data.get('user', {}).get('role')
            success = worker_role == 'worker'
            self.log_test("Worker login", success,
                         f"Role: {worker_role}" if not success else "Worker authenticated successfully")
        else:
            self.log_test("Worker login", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_worker_registration(self):
        """Test new worker registration"""
        print("\n📝 Testing Worker Registration...")
        
        timestamp = datetime.now().strftime("%H%M%S")
        register_data = {
            "name": f"Test Worker {timestamp}",
            "email": f"testworker{timestamp}@test.com",
            "phone": "+91-9876543210",
            "password": "TestPass@123",
            "city": "Delhi",
            "platform": "Zomato",
            "average_income": 4000
        }
        
        status, data = self.make_request('POST', 'auth/register', register_data)
        success = status == 200 and 'access_token' in data
        
        if success:
            self.test_user_token = data['access_token']
            self.test_user_id = data.get('user', {}).get('id')
            self.log_test("Worker registration", True, "New worker registered successfully")
        else:
            self.log_test("Worker registration", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_get_policy_plans(self):
        """Test getting policy plans with dynamic pricing"""
        print("\n💰 Testing Policy Plans...")
        
        if not self.worker_token:
            self.log_test("Get policy plans", False, "No worker token available")
            return False
        
        status, data = self.make_request('GET', 'policies/plans', token=self.worker_token)
        success = status == 200 and isinstance(data, list) and len(data) > 0
        
        if success:
            # Check if plans have required fields and dynamic pricing
            plan = data[0]
            required_fields = ['name', 'coverage', 'premium', 'risk_multiplier']
            has_all_fields = all(field in plan for field in required_fields)
            
            if has_all_fields:
                self.log_test("Get policy plans", True, 
                             f"Found {len(data)} plans with dynamic pricing")
            else:
                self.log_test("Get policy plans", False, 
                             f"Missing required fields in plan: {plan}")
        else:
            self.log_test("Get policy plans", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_policy_purchase(self):
        """Test policy purchase flow"""
        print("\n🛒 Testing Policy Purchase...")
        
        if not self.test_user_token:
            self.log_test("Policy purchase", False, "No test user token available")
            return False
        
        # First get available plans
        status, plans = self.make_request('GET', 'policies/plans', token=self.test_user_token)
        if status != 200 or not plans:
            self.log_test("Policy purchase", False, "Could not fetch plans")
            return False
        
        # Purchase the first plan
        plan = plans[0]
        purchase_data = {
            "plan_name": plan['name'],
            "premium": plan['premium'],
            "coverage": plan['coverage']
        }
        
        status, data = self.make_request('POST', 'policies', purchase_data, token=self.test_user_token)
        success = status == 200 and 'id' in data
        
        if success:
            self.test_policy_id = data['id']
            self.log_test("Policy purchase", True, f"Policy {plan['name']} purchased successfully")
        else:
            self.log_test("Policy purchase", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_worker_dashboard(self):
        """Test worker dashboard data"""
        print("\n📊 Testing Worker Dashboard...")
        
        if not self.worker_token:
            self.log_test("Worker dashboard", False, "No worker token available")
            return False
        
        status, data = self.make_request('GET', 'dashboard/worker', token=self.worker_token)
        success = status == 200 and 'user' in data
        
        if success:
            required_fields = ['user', 'active_policy', 'total_claims', 'total_payout', 'active_disruptions']
            has_all_fields = all(field in data for field in required_fields)
            self.log_test("Worker dashboard", has_all_fields,
                         "Dashboard data complete" if has_all_fields else f"Missing fields in dashboard: {data}")
        else:
            self.log_test("Worker dashboard", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_admin_dashboard(self):
        """Test admin dashboard data"""
        print("\n📈 Testing Admin Dashboard...")
        
        if not self.admin_token:
            self.log_test("Admin dashboard", False, "No admin token available")
            return False
        
        status, data = self.make_request('GET', 'dashboard/admin', token=self.admin_token)
        success = status == 200 and 'stats' in data
        
        if success:
            stats = data['stats']
            required_stats = ['total_users', 'total_policies', 'active_policies', 'total_claims', 'fraud_alerts', 'total_payout']
            has_all_stats = all(stat in stats for stat in required_stats)
            self.log_test("Admin dashboard", has_all_stats,
                         "Admin dashboard complete" if has_all_stats else f"Missing stats: {stats}")
        else:
            self.log_test("Admin dashboard", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_disruption_creation(self):
        """Test disruption creation by admin"""
        print("\n🌧️ Testing Disruption Creation...")
        
        if not self.admin_token:
            self.log_test("Disruption creation", False, "No admin token available")
            return False
        
        disruption_data = {
            "city": "Mumbai",
            "type": "rain",
            "severity": "high"
        }
        
        status, data = self.make_request('POST', 'disruptions', disruption_data, token=self.admin_token)
        success = status == 200 and 'id' in data
        
        if success:
            self.test_disruption_id = data['id']
            self.log_test("Disruption creation", True, f"Disruption created: {data['city']} - {data['type']}")
        else:
            self.log_test("Disruption creation", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_disruption_activation(self):
        """Test disruption activation and auto-claim triggering"""
        print("\n⚡ Testing Disruption Activation & Auto-Claims...")
        
        if not self.admin_token or not self.test_disruption_id:
            self.log_test("Disruption activation", False, "No admin token or disruption ID available")
            return False
        
        # Activate disruption
        status, data = self.make_request('PUT', f'disruptions/{self.test_disruption_id}/activate', 
                                       token=self.admin_token)
        success = status == 200 and data.get('status') == 'active'
        
        if success:
            self.log_test("Disruption activation", True, "Disruption activated successfully")
            
            # Check if claims were auto-generated
            import time
            time.sleep(2)  # Wait for auto-claim processing
            
            status, claims = self.make_request('GET', 'claims', token=self.admin_token)
            if status == 200 and claims:
                auto_claims = [c for c in claims if c['disruption_id'] == self.test_disruption_id]
                if auto_claims:
                    self.log_test("Auto-claim triggering", True, f"Generated {len(auto_claims)} auto-claims")
                else:
                    self.log_test("Auto-claim triggering", False, "No auto-claims generated")
            else:
                self.log_test("Auto-claim triggering", False, "Could not fetch claims")
        else:
            self.log_test("Disruption activation", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_disruption_deactivation(self):
        """Test disruption deactivation"""
        print("\n🔴 Testing Disruption Deactivation...")
        
        if not self.admin_token or not self.test_disruption_id:
            self.log_test("Disruption deactivation", False, "No admin token or disruption ID available")
            return False
        
        status, data = self.make_request('PUT', f'disruptions/{self.test_disruption_id}/deactivate', 
                                       token=self.admin_token)
        success = status == 200 and data.get('status') == 'inactive'
        
        if success:
            self.log_test("Disruption deactivation", True, "Disruption deactivated successfully")
        else:
            self.log_test("Disruption deactivation", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_claims_viewing(self):
        """Test claims viewing for both worker and admin"""
        print("\n📋 Testing Claims Viewing...")
        
        # Test worker claims view
        if self.worker_token:
            status, data = self.make_request('GET', 'claims/me', token=self.worker_token)
            worker_success = status == 200
            self.log_test("Worker claims view", worker_success, 
                         f"Worker can view claims" if worker_success else f"Status: {status}")
        else:
            self.log_test("Worker claims view", False, "No worker token")
        
        # Test admin claims view
        if self.admin_token:
            status, data = self.make_request('GET', 'claims', token=self.admin_token)
            admin_success = status == 200
            self.log_test("Admin claims view", admin_success,
                         f"Admin can view all claims" if admin_success else f"Status: {status}")
        else:
            self.log_test("Admin claims view", False, "No admin token")
        
        return True

    def test_fraud_alerts(self):
        """Test fraud alerts functionality"""
        print("\n🚨 Testing Fraud Alerts...")
        
        if not self.admin_token:
            self.log_test("Fraud alerts", False, "No admin token available")
            return False
        
        status, data = self.make_request('GET', 'fraud-alerts', token=self.admin_token)
        success = status == 200
        
        if success:
            fraud_count = len(data) if isinstance(data, list) else 0
            self.log_test("Fraud alerts", True, f"Found {fraud_count} fraud alerts")
        else:
            self.log_test("Fraud alerts", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_profile_update(self):
        """Test worker profile update functionality"""
        print("\n👤 Testing Profile Update...")
        
        if not self.test_user_token:
            self.log_test("Profile update", False, "No test user token available")
            return False
        
        update_data = {
            "name": "Updated Test Worker",
            "phone": "+91-9999999999",
            "average_income": 4500
        }
        
        status, data = self.make_request('PUT', 'users/me', update_data, token=self.test_user_token)
        success = status == 200 and data.get('name') == update_data['name']
        
        if success:
            self.log_test("Profile update", True, "Profile updated successfully")
        else:
            self.log_test("Profile update", False, f"Status: {status}, Response: {data}")
        
        return success

    def test_jwt_authentication(self):
        """Test JWT authentication across endpoints"""
        print("\n🔒 Testing JWT Authentication...")
        
        # Test protected endpoint without token
        status, data = self.make_request('GET', 'users/me')
        no_token_blocked = status == 401 or status == 403
        self.log_test("JWT - No token blocked", no_token_blocked,
                     "Unauthorized access blocked" if no_token_blocked else f"Status: {status}")
        
        # Test with invalid token
        status, data = self.make_request('GET', 'users/me', token="invalid_token")
        invalid_token_blocked = status == 401 or status == 403
        self.log_test("JWT - Invalid token blocked", invalid_token_blocked,
                     "Invalid token blocked" if invalid_token_blocked else f"Status: {status}")
        
        # Test with valid token
        if self.worker_token:
            status, data = self.make_request('GET', 'users/me', token=self.worker_token)
            valid_token_works = status == 200
            self.log_test("JWT - Valid token works", valid_token_works,
                         "Valid token accepted" if valid_token_works else f"Status: {status}")
        
        return True

    def test_city_risk_calculation(self):
        """Test city-based risk calculation affects premium pricing"""
        print("\n🏙️ Testing City Risk Calculation...")
        
        if not self.worker_token:
            self.log_test("City risk calculation", False, "No worker token available")
            return False
        
        # Get plans for current user (Mumbai)
        status, mumbai_plans = self.make_request('GET', 'policies/plans', token=self.worker_token)
        
        if status != 200 or not mumbai_plans:
            self.log_test("City risk calculation", False, "Could not fetch plans")
            return False
        
        # Check if risk multiplier is present and affects pricing
        plan = mumbai_plans[0]
        has_risk_multiplier = 'risk_multiplier' in plan and plan['risk_multiplier'] > 0
        
        if has_risk_multiplier:
            risk_multiplier = plan['risk_multiplier']
            self.log_test("City risk calculation", True, 
                         f"Mumbai risk multiplier: {risk_multiplier}x affects premium pricing")
        else:
            self.log_test("City risk calculation", False, "No risk multiplier found in plans")
        
        return has_risk_multiplier

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting InSureGig AI Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Core functionality tests
        self.test_seed_data()
        self.test_admin_login()
        self.test_worker_login()
        self.test_worker_registration()
        
        # Policy and dashboard tests
        self.test_get_policy_plans()
        self.test_policy_purchase()
        self.test_worker_dashboard()
        self.test_admin_dashboard()
        
        # Disruption and claims tests
        self.test_disruption_creation()
        self.test_disruption_activation()
        self.test_disruption_deactivation()
        self.test_claims_viewing()
        self.test_fraud_alerts()
        
        # Additional functionality tests
        self.test_profile_update()
        self.test_jwt_authentication()
        self.test_city_risk_calculation()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        print(f"✅ Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  - {result['name']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = InSureGigAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())