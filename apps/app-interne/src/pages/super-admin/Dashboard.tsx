import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Shield, UserCog, UsersRound } from 'lucide-react';
import { api } from '../../lib/api';

const SuperAdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<any[]>([]);

  useEffect(() => {
    api.getAccounts({ limit: 10 })
      .then((res) => setAccounts(res.data || []))
      .catch((error) => console.error('Failed to load accounts:', error))
      .finally(() => setLoading(false));
  }, []);

  const active = accounts.filter((account) => account.status === 'ACTIF').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Super Admin</h1>
          <p className="mt-1 text-sm text-slate-500">Gestion des accès, comptes et rôles de la plateforme interne.</p>
        </div>
        <Link to="/super-admin/accounts" className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">
          <UserCog size={17} className="mr-2" />
          Gérer les comptes
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <UsersRound className="mb-4 text-blue-700" />
          <p className="text-xs font-semibold uppercase text-slate-400">Comptes chargés</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{loading ? '...' : accounts.length}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <Shield className="mb-4 text-emerald-700" />
          <p className="text-xs font-semibold uppercase text-slate-400">Comptes actifs</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{loading ? '...' : active}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <UserCog className="mb-4 text-indigo-700" />
          <p className="text-xs font-semibold uppercase text-slate-400">Rôles gérés</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">6</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Derniers comptes</h2>
        </div>
        {loading ? (
          <div className="flex justify-center p-10 text-slate-400">
            <Loader2 className="animate-spin" />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {accounts.map((account) => (
              <div key={account.id_compte} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="font-medium text-slate-900">{account.personne?.prenom} {account.personne?.nom}</p>
                  <p className="text-sm text-slate-500">{account.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-700">{account.roles?.join(', ') || account.role_principal}</p>
                  <p className="text-xs text-slate-400">{account.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
