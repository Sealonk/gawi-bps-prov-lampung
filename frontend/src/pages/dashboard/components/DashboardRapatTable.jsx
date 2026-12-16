import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/ui/Table';

/**
 * DashboardRapatTable Component
 * 
 * Menampilkan agenda rapat BPS yang berlangsung hari ini.
 */
const DashboardRapatTable = ({ rapatToday = [] }) => {
  const navigate = useNavigate();

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Rapat Hari Ini
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Daftar kegiatan rapat dan zoom meeting hari ini
          </p>
        </div>
        <Button
          variant="link"
          size="sm"
          className="text-primary hover:text-primary/80 font-semibold"
          onClick={() => navigate('/rapat/booking')}
        >
          Lihat Semua
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700/60">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-12 text-center">No</TableHeaderCell>
              <TableHeaderCell>Kegiatan & Ruangan</TableHeaderCell>
              <TableHeaderCell>Waktu</TableHeaderCell>
              <TableHeaderCell>Penanggung Jawab</TableHeaderCell>
              <TableHeaderCell className="text-center w-24">Aksi</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rapatToday.length > 0 ? (
              rapatToday.map((item, idx) => (
                <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <TableCell className="text-center text-xs text-gray-500">{idx + 1}</TableCell>
                  <TableCell>
                    <div className="font-semibold text-gray-900 dark:text-white text-sm">
                      {item.topic}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      Ruangan: {item.room}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {item.time || '-'}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600 dark:text-gray-300">
                    {item.host}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/rapat/booking/${item.slug}`)}
                    >
                      Detail
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-gray-500">
                  Tidak ada agenda rapat yang dijadwalkan hari ini.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};

export default DashboardRapatTable;
