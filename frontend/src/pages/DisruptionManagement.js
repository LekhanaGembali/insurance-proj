import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Plus, Power, PowerOff } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DisruptionManagement() {
  const { getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [disruptions, setDisruptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    city: '',
    type: '',
    severity: ''
  });

  useEffect(() => {
    fetchDisruptions();
  }, []);

  const fetchDisruptions = async () => {
    try {
      const response = await axios.get(`${API_BASE}/disruptions`, {
        headers: getAuthHeader()
      });
      setDisruptions(response.data);
    } catch (error) {
      toast.error('Failed to load disruptions');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/disruptions`, formData, {
        headers: getAuthHeader()
      });
      toast.success('Disruption created successfully');
      setIsDialogOpen(false);
      setFormData({ city: '', type: '', severity: '' });
      fetchDisruptions();
    } catch (error) {
      toast.error('Failed to create disruption');
    }
  };

  const handleActivate = async (id) => {
    try {
      await axios.put(`${API_BASE}/disruptions/${id}/activate`, {}, {
        headers: getAuthHeader()
      });
      toast.success('Disruption activated! Claims are being processed automatically.');
      fetchDisruptions();
    } catch (error) {
      toast.error('Failed to activate disruption');
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await axios.put(`${API_BASE}/disruptions/${id}/deactivate`, {}, {
        headers: getAuthHeader()
      });
      toast.success('Disruption deactivated');
      fetchDisruptions();
    } catch (error) {
      toast.error('Failed to deactivate disruption');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-slate-600">Loading disruptions...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              onClick={() => navigate('/admin')}
              className="flex items-center gap-2 text-slate-700 hover:text-slate-900"
              data-testid="back-to-admin-btn"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Dashboard</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Disruption Management</h2>
            <p className="text-slate-600">Create and manage disruption events</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <button
                className="flex items-center gap-2 bg-blue-600 text-white rounded-md px-4 py-2 hover:bg-blue-700 transition-colors"
                data-testid="create-disruption-btn"
              >
                <Plus className="w-4 h-4" />
                Create Disruption
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Disruption</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4" data-testid="create-disruption-form">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    required
                    data-testid="disruption-city-select"
                  >
                    <option value="">Select city</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Pune">Pune</option>
                    <option value="Kolkata">Kolkata</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    required
                    data-testid="disruption-type-select"
                  >
                    <option value="">Select type</option>
                    <option value="rain">Heavy Rain</option>
                    <option value="heat">Extreme Heat</option>
                    <option value="pollution">Severe Pollution</option>
                    <option value="curfew">Curfew</option>
                    <option value="zone_closure">Zone Closure</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    required
                    data-testid="disruption-severity-select"
                  >
                    <option value="">Select severity</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white rounded-md px-4 py-2 hover:bg-blue-700 transition-colors"
                  data-testid="submit-disruption-btn"
                >
                  Create Disruption
                </button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden" data-testid="disruptions-list">
          {disruptions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-6 py-4">City</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Severity</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Created</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {disruptions.map((disruption) => (
                    <tr key={disruption.id} className="border-b border-slate-100 hover:bg-slate-50" data-testid={`disruption-row-${disruption.id}`}>
                      <td className="px-6 py-4 font-medium text-slate-900">{disruption.city}</td>
                      <td className="px-6 py-4 capitalize">{disruption.type.replace('_', ' ')}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          disruption.severity === 'high' ? 'bg-red-100 text-red-800' :
                          disruption.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {disruption.severity.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          disruption.status === 'active' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-800'
                        }`}>
                          {disruption.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">{new Date(disruption.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        {disruption.status === 'inactive' ? (
                          <button
                            onClick={() => handleActivate(disruption.id)}
                            className="flex items-center gap-1 text-green-600 hover:text-green-700 font-medium"
                            data-testid={`activate-disruption-${disruption.id}`}
                          >
                            <Power className="w-4 h-4" />
                            Activate
                          </button>
                        ) : (
                          <button
                            onClick={() => handleDeactivate(disruption.id)}
                            className="flex items-center gap-1 text-red-600 hover:text-red-700 font-medium"
                            data-testid={`deactivate-disruption-${disruption.id}`}
                          >
                            <PowerOff className="w-4 h-4" />
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              No disruptions created yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DisruptionManagement;
