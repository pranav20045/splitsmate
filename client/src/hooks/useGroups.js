import { useCallback, useEffect, useState } from 'react';
import { createGroupApi, listGroupsApi } from '../api/groups.api.js';

export const useGroups = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listGroupsApi();
      setGroups(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const createGroup = async (name) => {
    const group = await createGroupApi({ name });
    setGroups((prev) => [group, ...prev]);
    return group;
  };

  return { groups, loading, error, fetchGroups, createGroup };
};
