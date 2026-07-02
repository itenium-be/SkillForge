import { api } from './client';

export interface User {
  id: string;
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  teamIds: number[];
}

interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

interface FetchUsersParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  search?: string;
  role?: string;
}

export async function fetchUsers(params: FetchUsersParams): Promise<PagedResult<User>> {
  const response = await api.get<PagedResult<User>>('/api/user', { params });
  return response.data;
}

interface CreateUserPayload {
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  roles: string[];
  teamIds: number[];
}

interface UpdateUserPayload {
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  teamIds: number[];
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  const response = await api.post<User>('/api/user', payload);
  return response.data;
}

export async function updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
  const response = await api.put<User>(`/api/user/${id}`, payload);
  return response.data;
}
