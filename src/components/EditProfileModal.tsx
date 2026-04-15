import { useState, useEffect } from 'react';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; email: string }) => Promise<void>;
  initialName: string;
  initialEmail: string;
}

export default function EditProfileModal({
  isOpen,
  onClose,
  onSave,
  initialName,
  initialEmail,
}: EditProfileModalProps) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setEmail(initialEmail);
    }
  }, [isOpen, initialName, initialEmail]);

  const hasChanges = name.trim() !== initialName || email.trim() !== initialEmail;
  const isValid = name.trim().length >= 2 && /\S+@\S+\.\S+/.test(email.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChanges || !isValid || saving) return;
    setSaving(true);
    try {
      const payload: { name: string; email: string } = {
        name: name.trim(),
        email: email.trim(),
      };
      await onSave(payload);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <button className="modal-close-btn" onClick={onClose} type="button">
            Cancel
          </button>
          <h2>Edit Profile</h2>
          <button
            className="modal-save-btn"
            onClick={handleSubmit}
            disabled={!hasChanges || !isValid || saving}
            type="button"
          >
            {saving ? '...' : 'Save'}
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
              id="profile-name-input"
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              id="profile-email-input"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
