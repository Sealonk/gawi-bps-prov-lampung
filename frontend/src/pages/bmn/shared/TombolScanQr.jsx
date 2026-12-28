import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import Button from '../../../components/ui/Button';

/** Pintasan ke halaman Scan QR, dipakai di header Monitoring dan Pengajuan. */
const TombolScanQr = () => {
  const navigate = useNavigate();
  return <Button intent="submit" className="whitespace-nowrap" leftIcon={<QrCode size={18} />} onClick={() => navigate('/bmn/scan')}>Scan QR</Button>;
};

export default TombolScanQr;
