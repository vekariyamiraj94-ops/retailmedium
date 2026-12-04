import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send, Pencil, Trash2, X, AlertTriangle } from 'lucide-react';
import {
  NotificationItem,
  CreateNotificationInput,
  CreateNotificationSchema,
  UpdateNotificationInput,
  UpdateNotificationSchema
} from '@supermarket/shared';
import { api } from '../../api/client';
import { ImageUploadField } from '../ImageUploadField';

interface AdminNotificationsTabProps {
  notifications: NotificationItem[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

export const AdminNotificationsTab: React.FC<AdminNotificationsTabProps> = ({
  notifications,
  onRefresh,
  onNotice
}) => {
  const [sendingNotif, setSendingNotif] = useState(false);
  const [selectedNotifIds, setSelectedNotifIds] = useState<string[]>([]);
  const [editingNotification, setEditingNotification] = useState<NotificationItem | null>(null);
  const [deleteNotifModal, setDeleteNotifModal] = useState<{
    mode: 'single' | 'bulk';
    ids: string[];
    label: string;
  } | null>(null);

  const notificationForm = useForm<CreateNotificationInput>({
    resolver: zodResolver(CreateNotificationSchema),
    defaultValues: {
      title: '',
      message: '',
      type: 'special_offer',
      targetAudience: 'all_customers',
      priority: 'normal',
      imageUrl: '',
      channels: { inApp: true, email: false, push: true }
    }
  });

  const editNotificationForm = useForm<UpdateNotificationInput>({
    resolver: zodResolver(UpdateNotificationSchema),
    defaultValues: {
      title: '',
      message: '',
      type: 'special_offer',
      priority: 'normal',
      imageUrl: ''
    }
  });

  const onSendNotification = async (data: CreateNotificationInput) => {
    try {
      setSendingNotif(true);
      await api.sendNotification(data);
      notificationForm.reset({
        title: '',
        message: '',
        type: 'special_offer',
        targetAudience: 'all_customers',
        priority: 'normal',
        imageUrl: '',
        channels: { inApp: true, email: false, push: true }
      });
      await onRefresh();
      onNotice('success', `Notification "${data.title}" broadcasted to customers in real time!`);
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to send notification');
    } finally {
      setSendingNotif(false);
    }
  };

  const openEditNotification = (n: NotificationItem) => {
    setEditingNotification(n);
    editNotificationForm.reset({
      title: n.title,
      message: n.message,
      type: n.type,
      priority: n.priority,
      imageUrl: n.imageUrl || ''
    });
  };

  const onSaveNotificationEdit = async (data: UpdateNotificationInput) => {
    if (!editingNotification) return;
    try {
      await api.updateNotification(editingNotification.id, data);
      setEditingNotification(null);
      await onRefresh();
      onNotice('success', `Notification "${data.title}" updated.`);
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to update notification');
    }
  };

  const toggleSelectNotification = (id: string) => {
    setSelectedNotifIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allNotificationsSelected =
    notifications.length > 0 && selectedNotifIds.length === notifications.length;

  const toggleSelectAllNotifications = () => {
    if (allNotificationsSelected) {
      setSelectedNotifIds([]);
    } else {
      setSelectedNotifIds(notifications.map((n) => n.id));
    }
  };

  const handleConfirmDeleteNotifications = async () => {
    if (!deleteNotifModal) return;
    try {
      if (deleteNotifModal.mode === 'single') {
        await api.deleteNotification(deleteNotifModal.ids[0]);
        onNotice('success', 'Notification deleted permanently.');
      } else {
        const res = await api.bulkDeleteNotifications(deleteNotifModal.ids);
        onNotice('success', `Deleted ${res.deletedCount} notification(s) permanently.`);
      }
      setSelectedNotifIds((prev) => prev.filter((id) => !deleteNotifModal.ids.includes(id)));
      setDeleteNotifModal(null);
      await onRefresh();
    } catch (err: any) {
      onNotice('error', err.message || 'Failed to delete notification(s)');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Notifications Management</h1>
        <p className="text-xs text-slate-500">
          Broadcast real-time store alerts via Socket.IO, Email, and Web Push, and manage sent notification history.
        </p>
      </div>

      {/* Create & Send Form */}
      <form
        onSubmit={notificationForm.handleSubmit(onSendNotification)}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
        noValidate
      >
        <h2 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2">
          <Send className="w-4 h-4 text-emerald-600" />
          <span>Compose & Broadcast Customer Notification</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label className="block text-xs font-bold text-slate-700 mb-1">Notification Title *</label>
            <input
              {...notificationForm.register('title')}
              placeholder="e.g. Weekend Savings on Staples!"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {notificationForm.formState.errors.title && (
              <p className="text-[11px] text-rose-600 mt-1">
                {notificationForm.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Notification Type *</label>
            <select
              {...notificationForm.register('type')}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
            >
              <option value="special_offer">Special Offer</option>
              <option value="new_product">New Product Arrival</option>
              <option value="discount">Discount Deal</option>
              <option value="festival_offer">Festival Offer</option>
              <option value="stock_update">Fresh Stock Restock</option>
              <option value="general_announcement">General Announcement</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
            <select
              {...notificationForm.register('priority')}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
            >
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent Flash Alert</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Message Body *</label>
          <textarea
            rows={3}
            {...notificationForm.register('message')}
            placeholder="Share product details, INR prices (₹), or limited-time validity..."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {notificationForm.formState.errors.message && (
            <p className="text-[11px] text-rose-600 mt-1">
              {notificationForm.formState.errors.message.message}
            </p>
          )}
        </div>

        <ImageUploadField
          label="Optional Promotional Image"
          value={notificationForm.watch('imageUrl') || ''}
          onChange={(url) => notificationForm.setValue('imageUrl', url, { shouldValidate: true })}
          error={notificationForm.formState.errors.imageUrl?.message}
        />

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
            <span className="text-slate-500">Delivery Channels:</span>
            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input
                type="checkbox"
                {...notificationForm.register('channels.inApp')}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span>In-App (Socket.IO)</span>
            </label>
            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input
                type="checkbox"
                {...notificationForm.register('channels.email')}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span>Email</span>
            </label>
            <label className="flex items-center space-x-1.5 cursor-pointer">
              <input
                type="checkbox"
                {...notificationForm.register('channels.push')}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span>Browser Push</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={sendingNotif}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center space-x-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{sendingNotif ? 'Broadcasting...' : 'Send Notification'}</span>
          </button>
        </div>
      </form>

      {/* Sent History Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <h2 className="font-extrabold text-sm text-slate-900">
              Sent Notification History ({notifications.length})
            </h2>
            {notifications.length > 0 && (
              <label className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allNotificationsSelected}
                  onChange={toggleSelectAllNotifications}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Select All</span>
              </label>
            )}
          </div>

          {selectedNotifIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setDeleteNotifModal({
                  mode: 'bulk',
                  ids: selectedNotifIds,
                  label: `${selectedNotifIds.length} selected notification(s)`
                })
              }
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 self-start cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected ({selectedNotifIds.length})</span>
            </button>
          )}
        </div>

        {notifications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                  <th className="py-2.5 px-3 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all notifications"
                      checked={allNotificationsSelected}
                      onChange={toggleSelectAllNotifications}
                      className="w-4 h-4 rounded text-emerald-600"
                    />
                  </th>
                  <th className="py-2.5 px-3">Title & Message</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Delivery Status</th>
                  <th className="py-2.5 px-3">Sent At</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notifications.map((n) => {
                  const isChecked = selectedNotifIds.includes(n.id);
                  return (
                    <tr
                      key={n.id}
                      className={isChecked ? 'bg-rose-50/40' : 'hover:bg-slate-50/60'}
                    >
                      <td className="py-3 px-3 align-top">
                        <input
                          type="checkbox"
                          aria-label={`Select ${n.title}`}
                          checked={isChecked}
                          onChange={() => toggleSelectNotification(n.id)}
                          className="w-4 h-4 rounded text-emerald-600 mt-0.5"
                        />
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="font-bold text-slate-900 truncate">{n.title}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {n.message}
                        </div>
                      </td>
                      <td className="py-3 px-3 capitalize text-slate-600 whitespace-nowrap">
                        {n.type.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-3 capitalize font-semibold">{n.priority}</td>
                      <td className="py-3 px-3 space-y-1 text-[11px]">
                        <div>
                          <strong className="text-slate-700">In-App:</strong>{' '}
                          <span className="text-emerald-700">{n.deliveryStatus.inApp.status}</span>
                        </div>
                        <div>
                          <strong className="text-slate-700">Email:</strong>{' '}
                          <span className="text-slate-600">{n.deliveryStatus.email.status}</span>
                        </div>
                        <div>
                          <strong className="text-slate-700">Push:</strong>{' '}
                          <span className="text-slate-600">{n.deliveryStatus.push.status}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                        {new Date(n.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => openEditNotification(n)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                            title="Edit notification"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteNotifModal({
                                mode: 'single',
                                ids: [n.id],
                                label: `"${n.title}"`
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            title="Delete notification"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-400">
            No notifications have been sent yet.
          </div>
        )}
      </div>

      {/* Edit Notification Modal */}
      {editingNotification && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base text-slate-900">Edit Notification</h2>
              <button
                type="button"
                onClick={() => setEditingNotification(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={editNotificationForm.handleSubmit(onSaveNotificationEdit)}
              className="space-y-4"
              noValidate
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
                <input
                  {...editNotificationForm.register('title')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Type</label>
                  <select
                    {...editNotificationForm.register('type')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="special_offer">Special Offer</option>
                    <option value="new_product">New Product Arrival</option>
                    <option value="discount">Discount Deal</option>
                    <option value="festival_offer">Festival Offer</option>
                    <option value="stock_update">Fresh Stock Restock</option>
                    <option value="general_announcement">General Announcement</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    {...editNotificationForm.register('priority')}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="normal">Normal</option>
                    <option value="important">Important</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Message *</label>
                <textarea
                  rows={3}
                  {...editNotificationForm.register('message')}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingNotification(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Save Notification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteNotifModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-2 text-rose-700">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-extrabold text-base text-slate-900">Confirm Deletion</h3>
            </div>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete <strong>{deleteNotifModal.label}</strong>? It will be
              removed permanently from customer feeds across all connected browsers.
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setDeleteNotifModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteNotifications}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
