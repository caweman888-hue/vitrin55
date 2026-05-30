'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ConfirmModal from '@/components/ConfirmModal';

// contact_messages koleksiyonunu henüz db.ts icinde Tanimlamadik ama 
// manuel olarak string verebiliriz: 'contact_messages'

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      // index hatasi almamak icin collection cekip js'de siralayalim. Eger index varsa orderBy('createdAt', 'desc') kullanilabilir.
      const q = query(collection(db, 'contact_messages'));
      const snap = await getDocs(q);
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      
      data.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setMessages(data);
    } catch (err) {
      console.error("Mesajlar cekilemedi", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string, currentStatus: boolean) => {
    if (currentStatus) return; // Zaten okunduysa islem yapma
    
    setActionLoading(id);
    try {
      await updateDoc(doc(db, 'contact_messages', id), {
        isRead: true,
        updatedAt: new Date()
      });
      setMessages(prev => prev.map(m => m.id === id ? { ...m, isRead: true } : m));
    } catch (error) {
      console.error("Guncelleme hatasi", error);
      alert("Durum güncellenirken hata oluştu.");
    } finally {
      setActionLoading(null);
    }
  };

  const openDeleteModal = (msg: any) => {
    setMessageToDelete(msg);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!messageToDelete) return;
    
    setActionLoading(messageToDelete.id);
    try {
      await deleteDoc(doc(db, 'contact_messages', messageToDelete.id));
      setMessages(prev => prev.filter(m => m.id !== messageToDelete.id));
    } catch (error) {
      console.error("Silme hatasi", error);
      alert("Mesaj silinirken bir hata oluştu.");
    } finally {
      setActionLoading(null);
      setMessageToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">İletişim Mesajları</h1>
          <p className="mt-2 text-sm text-gray-600">Web sitesi üzerinden gelen iletişim formu mesajlarını buradan yönetebilirsiniz.</p>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg bg-white">
              {loading ? (
                <div className="p-10 flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="p-10 text-center text-gray-500">Henüz hiç mesajınız bulunmuyor.</div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durum</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gönderen Bilgileri</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mesaj</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tarih</th>
                      <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {messages.map((msg) => (
                      <tr key={msg.id} className={`hover:bg-gray-50 ${!msg.isRead ? 'bg-blue-50/50' : ''}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {msg.isRead ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                              Okundu
                            </span>
                          ) : (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 animate-pulse">
                              Yeni Mesaj
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-gray-900">{msg.fullName}</div>
                          <div className="text-sm text-gray-500"><a href={`tel:${msg.phone}`} className="hover:text-blue-600">{msg.phone}</a></div>
                          <div className="text-sm text-gray-500"><a href={`mailto:${msg.email}`} className="hover:text-blue-600">{msg.email}</a></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 whitespace-pre-wrap max-w-md max-h-24 overflow-y-auto">
                            {msg.message}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleString('tr-TR') : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          {actionLoading === msg.id ? (
                            <span className="text-gray-400">İşleniyor...</span>
                          ) : (
                            <div className="flex flex-col items-end space-y-2">
                              {!msg.isRead && (
                                <button onClick={() => handleMarkAsRead(msg.id, !!msg.isRead)} className="text-blue-600 hover:text-blue-900">
                                  Okundu İşaretle
                                </button>
                              )}
                              <button onClick={() => openDeleteModal(msg)} className="text-red-600 hover:text-red-900">Sil</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Mesajı Sil"
        description="Bu mesajı kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz."
        confirmText="Evet, Sil"
        cancelText="Vazgeç"
      />
    </div>
  );
}
