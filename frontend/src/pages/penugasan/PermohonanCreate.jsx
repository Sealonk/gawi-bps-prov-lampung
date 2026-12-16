import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { permohonanListKey } from '../../services/perjalananDinasService';
import PermohonanFormBase from './PermohonanFormBase';
import {
  createPermohonan,
  submitPermohonan
} from '../../services/perjalananDinasService';

const PermohonanCreate = () => {
  const queryClient = useQueryClient();
  const handleSubmit = async payload => {
    const isSubmit = payload.status === 'submit';
    const res = await createPermohonan(payload);
    void queryClient.invalidateQueries({ queryKey: permohonanListKey });

    if (isSubmit && res) {
      const data = res.data || res;
      const newId =
        (data && (data.id || data.permohonan_id || data.permohonan?.id)) ||
        (data && data.data && (data.data.id || data.data.permohonan_id));

      if (newId) {
        await submitPermohonan(newId);
        void queryClient.invalidateQueries({ queryKey: permohonanListKey });
      }
    }
  };

  return <PermohonanFormBase mode="create" initialData={null} onSubmit={handleSubmit} />;
};

export default PermohonanCreate;
