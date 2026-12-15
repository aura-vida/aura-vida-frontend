import { api } from './api';

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  phone?: string;
  category?: string;
  subject?: string;
  type?: string;
}

export const submitContact = async (payload: ContactPayload) => {
  return api<{ message: string; data?: unknown }>('/api/contact', {
    method: 'POST',
    body: payload,
  });
};
