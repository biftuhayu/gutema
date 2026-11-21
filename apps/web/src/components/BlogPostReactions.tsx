'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { setBlogPostReaction } from '@/app/dashboard/actions';
import type { BlogPostEngagement } from '@/lib/types';

const EMOJI_REACTIONS = ['😂', '👏', '🔥', '😍', '🎉', '🙏', '😊', '💯'];

export function BlogPostReactions({
  postId,
  slug,
  engagement,
  onMessageClick,
}: {
  postId: number;
  slug: string;
  engagement: Pick<BlogPostEngagement, 'reactionCounts' | 'myReaction'>;
  onMessageClick: () => void;
}) {
  const router = useRouter();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [state, action, pending] = useActionState(
    setBlogPostReaction.bind(null, postId, slug),
    undefined,
  );
  const activeReaction = engagement.myReaction;
  const commonReactions = [
    { reaction: 'like', icon: '👍', label: 'Like', count: engagement.reactionCounts.like },
    { reaction: 'love', icon: '❤️', label: 'Love', count: engagement.reactionCounts.love },
    { reaction: 'dislike', icon: '👎', label: 'Dislike', count: engagement.reactionCounts.dislike },
  ] as const;

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [router, state]);

  return (
    <footer className="blog-reaction-footer" aria-label="React to this story">
      <strong className="blog-reaction-prompt">React to this story</strong>
      <div className="blog-reaction-list">
        {commonReactions.map(({ reaction, icon, label, count }) => (
          <form action={action} key={reaction}>
            <input type="hidden" name="reaction" value={reaction} />
            <button
              className={`blog-reaction${activeReaction?.reaction === reaction ? ' is-selected' : ''}`}
              type="submit"
              aria-pressed={activeReaction?.reaction === reaction}
              disabled={pending}
            >
              <span aria-hidden="true">{icon}</span>
              <span>{label}</span>
              <strong>{count}</strong>
            </button>
          </form>
        ))}
      </div>
      <button
        className="blog-emoji-toggle"
        type="button"
        aria-expanded={showEmojiPicker}
        onClick={() => setShowEmojiPicker((value) => !value)}
      >
        <span aria-hidden="true">😊</span>
        {showEmojiPicker ? 'Close' : 'Emoji'}
      </button>
      <button
        className="blog-message-link"
        type="button"
        aria-haspopup="dialog"
        onClick={onMessageClick}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 5.5h16v11H9l-5 3v-14Z" />
          <path d="M8 9.5h8M8 13h5" />
        </svg>
        Message
      </button>
      {showEmojiPicker && (
        <div className="blog-emoji-picker" role="group" aria-label="Choose an emoji reaction">
          {EMOJI_REACTIONS.map((emoji) => (
            <form action={action} key={emoji}>
              <input type="hidden" name="reaction" value="emoji" />
              <input type="hidden" name="emoji" value={emoji} />
              <button
                type="submit"
                aria-label={`React with ${emoji}, ${engagement.reactionCounts.emojis[emoji] ?? 0} reactions`}
                aria-pressed={activeReaction?.reaction === 'emoji' && activeReaction.emoji === emoji}
                className={activeReaction?.reaction === 'emoji' && activeReaction.emoji === emoji ? 'is-selected' : ''}
                disabled={pending}
              >
                <span aria-hidden="true">{emoji}</span>
                <small>{engagement.reactionCounts.emojis[emoji] ?? 0}</small>
              </button>
            </form>
          ))}
        </div>
      )}
      {state?.error && <p className="error" role="alert">{state.error}</p>}
    </footer>
  );
}
