'use client';

import { useActionState, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { addBlogPostComment } from '@/app/dashboard/actions';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';

const COMMENT_EMOJIS = ['😊', '😂', '❤️', '👍', '🙏', '🎉'];

export function BlogPostDiscussion({
  postId,
  slug,
  commenterName,
  onReplySubmitted,
}: {
  postId: number;
  slug: string;
  commenterName: string;
  onReplySubmitted: () => void;
}) {
  const router = useRouter();
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const commentForm = useRef<HTMLFormElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const [state, action, pending] = useActionState(
    addBlogPostComment.bind(null, postId, slug),
    undefined,
  );

  useEffect(() => {
    if (state?.ok) {
      commentForm.current?.reset();
      setSelectedPhoto(null);
      setPhotoError('');
      setShowEmojiPicker(false);
      onReplySubmitted();
      router.refresh();
    }
  }, [onReplySubmitted, router, state]);

  useEffect(() => {
    if (!selectedPhoto) {
      setPhotoPreview(null);
      return;
    }
    const preview = URL.createObjectURL(selectedPhoto);
    setPhotoPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [selectedPhoto]);

  const selectPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.currentTarget.files?.[0] ?? null;
    setPhotoError('');
    if (photo && !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
      setPhotoError('Choose a JPEG, PNG, or WebP photo.');
      event.currentTarget.value = '';
      setSelectedPhoto(null);
      return;
    }
    if (photo && photo.size > 5 * 1024 * 1024) {
      setPhotoError('Photo replies must be 5 MB or smaller.');
      event.currentTarget.value = '';
      setSelectedPhoto(null);
      return;
    }
    setSelectedPhoto(photo);
  };

  const insertEmoji = (emoji: string) => {
    const input = messageInput.current;
    if (!input) return;
    input.setRangeText(emoji, input.selectionStart, input.selectionEnd, 'end');
    input.focus();
    setShowEmojiPicker(false);
  };

  return (
    <div className="blog-comment-composer">
      <ProfilePhoto
        name={commenterName}
        src="/dashboard/profile/photo"
        className="blog-comment-composer-avatar"
      />
      <form id="blog-discussion-reply" ref={commentForm} action={action} className="blog-comment-form">
        <textarea
          ref={messageInput}
          id="blog-comment-message"
          name="content"
          rows={4}
          maxLength={2000}
          aria-label="Write a message"
          placeholder="Write a comment..."
        />
        {photoPreview && (
          <div className="blog-comment-photo-preview">
            <img src={photoPreview} alt="Selected photo reply preview" />
            <button
              className="link"
              type="button"
              onClick={() => {
                setSelectedPhoto(null);
                setPhotoError('');
                if (photoInput.current) photoInput.current.value = '';
              }}
            >
              Remove photo
            </button>
          </div>
        )}
        <div className="blog-comment-form-actions">
          <div className="blog-comment-composer-tools">
            <label className="blog-comment-photo-picker">
              <span aria-hidden="true">＋</span>
              Add photo
              <input
                ref={photoInput}
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
                onChange={selectPhoto}
                disabled={pending}
              />
            </label>
            <button
              className="blog-comment-emoji-toggle"
              type="button"
              aria-expanded={showEmojiPicker}
              onClick={() => setShowEmojiPicker((value) => !value)}
            >
              <span aria-hidden="true">😊</span> Emoji
            </button>
          </div>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? 'Sending…' : 'Send reply'}
          </button>
        </div>
        {showEmojiPicker && (
          <div className="blog-comment-emoji-picker" role="group" aria-label="Insert an emoji">
            {COMMENT_EMOJIS.map((emoji) => (
              <button key={emoji} type="button" aria-label={`Insert ${emoji}`} onClick={() => insertEmoji(emoji)}>
                {emoji}
              </button>
            ))}
          </div>
        )}
        {photoError && <p className="error" role="alert">{photoError}</p>}
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        <p className="blog-comment-help">Messages are limited to 2,000 characters. Photos up to 5 MB.</p>
      </form>
    </div>
  );
}
