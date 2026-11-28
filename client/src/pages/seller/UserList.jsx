import React, { useEffect, useState, useCallback } from 'react';
import { useAppContext } from '../../context/AppContext';
import toast from 'react-hot-toast';

const UserList = () => {
  const { backendUrl, sellerToken } = useAppContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchUsers = useCallback(async () => {
    if (!sellerToken) return;
    try {
      setLoading(true);
      const res = await fetch(`${backendUrl}/api/admin/users`, {
        headers: { token: sellerToken },
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
      } else {
        toast.error(data.message || 'Failed to load users');
      }
    } catch (err) {
      toast.error(err.message || 'Error fetching user list');
    } finally {
      setLoading(false);
    }
  }, [backendUrl, sellerToken]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Block User
  const handleBlockUser = async (user) => {
    if (!window.confirm(`Are you sure you want to block "${user.name}"? They will immediately lose access to Fresh Mart.`)) {
      return;
    }
    try {
      setActionLoadingId(user._id);
      const res = await fetch(`${backendUrl}/api/admin/users/block`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          token: sellerToken,
        },
        body: JSON.stringify({ userId: user._id }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || `User "${user.name}" blocked successfully`);
        setUsers((prev) =>
          prev.map((u) => (u._id === user._id ? { ...u, status: 'Blocked' } : u))
        );
      } else {
        toast.error(data.message || 'Failed to block user');
      }
    } catch (err) {
      toast.error(err.message || 'Error blocking user');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Unblock User
  const handleUnblockUser = async (user) => {
    try {
      setActionLoadingId(user._id);
      const res = await fetch(`${backendUrl}/api/admin/users/unblock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          token: sellerToken,
        },
        body: JSON.stringify({ userId: user._id }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || `User "${user.name}" unblocked successfully`);
        setUsers((prev) =>
          prev.map((u) => (u._id === user._id ? { ...u, status: 'Active' } : u))
        );
      } else {
        toast.error(data.message || 'Failed to unblock user');
      }
    } catch (err) {
      toast.error(err.message || 'Error unblocking user');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Delete User
  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Are you sure you want to permanently delete user "${user.name}"? Related order history will be safely preserved.`)) {
      return;
    }
    try {
      setActionLoadingId(user._id);
      const res = await fetch(`${backendUrl}/api/admin/users/delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          token: sellerToken,
        },
        body: JSON.stringify({ userId: user._id }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'User deleted successfully');
        setUsers((prev) => prev.filter((u) => u._id !== user._id));
      } else {
        toast.error(data.message || 'Failed to delete user');
      }
    } catch (err) {
      toast.error(err.message || 'Error deleting user');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(u.name || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q) ||
      String(u.userId || '').toLowerCase().includes(q) ||
      String(u._id || '').toLowerCase().includes(q) ||
      String(u.phone || '').includes(q);

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && (u.status === 'Active' || !u.status)) ||
      (statusFilter === 'blocked' && u.status === 'Blocked');

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Page Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">User Management</h1>
          <p className="text-sm text-gray-500">View, manage, block, and unblock customer accounts in MongoDB</p>
        </div>
        <button
          onClick={fetchUsers}
          className="px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-sm font-semibold transition cursor-pointer self-start sm:self-auto flex items-center gap-1.5"
        >
          <span>↻</span>
          <span>Refresh</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by User ID, Name, Email, or Phone..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-primary transition"
          />
          <span className="absolute left-3 top-2.5 text-gray-400 text-xs">🔍</span>
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              statusFilter === 'all' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            All ({users.length})
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              statusFilter === 'active' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Active ({users.filter((u) => u.status !== 'Blocked').length})
          </button>
          <button
            onClick={() => setStatusFilter('blocked')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              statusFilter === 'blocked' ? 'bg-white text-rose-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Blocked ({users.filter((u) => u.status === 'Blocked').length})
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-base font-bold text-gray-800">Customer Accounts</h2>
          <span className="text-xs text-gray-500 font-medium">
            Showing {filteredUsers.length} of {users.length} users
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-500 font-medium">Loading customer accounts from MongoDB...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-gray-500 font-medium">
            {search || statusFilter !== 'all' ? 'No users matching your filter.' : 'No registered users in MongoDB yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[750px]">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                  <th className="px-4 py-3.5">User ID</th>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Registered Date</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredUsers.map((user) => {
                  const isBlocked = user.status === 'Blocked';
                  const regDate = user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                    : 'N/A';
                  const isBusy = actionLoadingId === user._id;

                  return (
                    <tr key={user._id} className="hover:bg-gray-50/60 transition">
                      {/* User ID */}
                      <td className="px-4 py-4">
                        <span className="font-mono text-xs font-bold bg-gray-100 px-2 py-1 rounded text-gray-700">
                          {user.userId || user._id}
                        </span>
                      </td>

                      {/* Name & Phone */}
                      <td className="px-4 py-4 font-semibold text-gray-800">
                        {user.name}
                        {user.phone && <p className="text-xs text-gray-400 font-normal">{user.phone}</p>}
                      </td>

                      {/* Email */}
                      <td className="px-4 py-4 text-gray-600 font-medium">{user.email}</td>

                      {/* Registration Date */}
                      <td className="px-4 py-4 text-xs text-gray-500 whitespace-nowrap">{regDate}</td>

                      {/* Account Status Badge */}
                      <td className="px-4 py-4 text-center">
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1 ${
                            isBlocked
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isBlocked ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          ></span>
                          {isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {isBlocked ? (
                            <button
                              onClick={() => handleUnblockUser(user)}
                              disabled={isBusy}
                              className="px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                              title="Restore account access"
                            >
                              Unblock
                            </button>
                          ) : (
                            <button
                              onClick={() => handleBlockUser(user)}
                              disabled={isBusy}
                              className="px-3 py-1 bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white border border-amber-200 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                              title="Block user from website access"
                            >
                              Block
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteUser(user)}
                            disabled={isBusy}
                            className="px-3 py-1 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                            title="Delete user account"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserList;
