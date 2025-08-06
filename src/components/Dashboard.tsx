import React from 'react';
import { TrendingUp, Cloud, Droplets, Thermometer, DollarSign, BarChart3, AlertTriangle } from 'lucide-react';
import { User, Interaction } from '../App';

interface DashboardProps {
  user: User;
  interactions: Interaction[];
  weatherData: any;
}

export function Dashboard({ user, interactions, weatherData }: DashboardProps) {
  const recentInteractions = interactions.slice(-5);
  const totalInteractions = interactions.length;
  const positiveInteractions = interactions.filter(i => i.sentiment === 'positive').length;

  const getDashboardContent = () => {
    switch (user.role) {
      case 'farmer':
        return (
          <>
            <DashboardCard
              title="Weather Today"
              value={weatherData ? `${weatherData.temperature}°C` : 'Loading...'}
              subtitle={weatherData ? weatherData.description : ''}
              icon={<Cloud className="w-5 h-5" />}
              color="blue"
            />
            <DashboardCard
              title="Humidity"
              value={weatherData ? `${weatherData.humidity}%` : 'Loading...'}
              subtitle="Current level"
              icon={<Droplets className="w-5 h-5" />}
              color="cyan"
            />
            <DashboardCard
              title="Crop Alerts"
              value="2"
              subtitle="Action needed"
              icon={<AlertTriangle className="w-5 h-5" />}
              color="orange"
            />
          </>
        );
      case 'lender':
        return (
          <>
            <DashboardCard
              title="Loan Applications"
              value="12"
              subtitle="This month"
              icon={<DollarSign className="w-5 h-5" />}
              color="green"
            />
            <DashboardCard
              title="Risk Score"
              value="Low"
              subtitle="Current portfolio"
              icon={<BarChart3 className="w-5 h-5" />}
              color="blue"
            />
            <DashboardCard
              title="Approval Rate"
              value="85%"
              subtitle="Last 30 days"
              icon={<TrendingUp className="w-5 h-5" />}
              color="emerald"
            />
          </>
        );
      case 'buyer':
        return (
          <>
            <DashboardCard
              title="Market Price"
              value="₹45/kg"
              subtitle="Tomato (Today)"
              icon={<TrendingUp className="w-5 h-5" />}
              color="green"
            />
            <DashboardCard
              title="Available Stock"
              value="2.5T"
              subtitle="In your area"
              icon={<BarChart3 className="w-5 h-5" />}
              color="blue"
            />
            <DashboardCard
              title="Quality Grade"
              value="A+"
              subtitle="Average rating"
              icon={<AlertTriangle className="w-5 h-5" />}
              color="emerald"
            />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4">
        {getDashboardContent()}
      </div>

      {/* Interaction Stats */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Your Activity</h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">Total Queries</span>
            <span className="font-semibold text-gray-800">{totalInteractions}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Helpful Responses</span>
            <span className="font-semibold text-green-600">{positiveInteractions}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Success Rate</span>
            <span className="font-semibold text-blue-600">
              {totalInteractions > 0 ? Math.round((positiveInteractions / totalInteractions) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {recentInteractions.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Questions</h3>
          <div className="space-y-3">
            {recentInteractions.map((interaction) => (
              <div key={interaction.id} className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-800 font-medium truncate">
                  {interaction.query}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(interaction.timestamp).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface DashboardCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
}

function DashboardCard({ title, value, subtitle, icon, color }: DashboardCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    cyan: 'bg-cyan-100 text-cyan-600',
    orange: 'bg-orange-100 text-orange-600',
    emerald: 'bg-emerald-100 text-emerald-600'
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-600">{title}</h3>
        <div className={`p-2 rounded-lg ${colorClasses[color as keyof typeof colorClasses]}`}>
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-800 mb-1">{value}</p>
      <p className="text-sm text-gray-500">{subtitle}</p>
    </div>
  );
}