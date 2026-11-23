'use client';

import { useCallback, useRef } from 'react';
import { deleteBlogPostComment, updateBlogPostComment } from '@/app/dashboard/actions';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import { BlogPostDiscussion } from '@/components/blog/BlogPostDiscussion';
import { BlogPostReactions } from '@/components/blog/BlogPostReactions';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';
import type { BlogPostEngagement as BlogPostEngagementData, Role } from '@app/types';

export function BlogPostEngagement({
  postId,
  slug,
  postTitle,
  postExcerpt,
  commenterName,
  currentUserId,
  currentUserRole,
  engagement,
}: {
  postId: number;
  slug: string;
  postTitle: string;
  postExcerpt: string;
  commenterName: string;
  currentUserId: number;
  currentUserRole: Role;
  engagement: BlogPostEngagementData;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeAfterReply = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      {engagement.comments.length > 0 && (
        <section
          className="blog-discussion blog-inline-discussion"
          aria-labelledby="blog-inline-comments-title"
        >
          <header className="blog-discussion-heading">
            <h2 id="blog-inline-comments-title">Comments</h2>
            <span className="blog-discussion-count">
              {engagement.comments.length} {engagement.comments.length === 1 ? 'reply' : 'replies'}
            </span>
          </header>
          <div className="blog-comment-list">
            {engagement.comments.map((comment) => (
              <article className="blog-comment" key={comment.id}>
                <ProfilePhoto
                  name={comment.authorName}
                  src={`/dashboard/users/${comment.userId}/photo`}
                  className="blog-comment-avatar"
                />
                <div className="blog-comment-content">
                  <header>
                    <strong>{comment.authorName}</strong>
                    <time dateTime={comment.createdAt}>
                      {new Date(comment.createdAt).toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: 'Africa/Addis_Ababa',
                      })}
                    </time>
                    {comment.updatedAt && (
                      <time className="blog-comment-edited" dateTime={comment.updatedAt}>
                        Edited {new Date(comment.updatedAt).toLocaleString('en-GB', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                          timeZone: 'Africa/Addis_Ababa',
                        })}
                      </time>
                    )}
                    {(currentUserRole === 'admin' || comment.userId === currentUserId) && (
                      <div className="blog-comment-actions">
                        {comment.userId === currentUserId && (
                          <EditButton
                            title="Edit comment"
                            eyebrow="COMMENT"
                            dialogClassName="blog-comment-edit-dialog"
                            buttonLabel="Edit"
                            buttonClassName="blog-comment-edit-button"
                          >
                            <ActionForm
                              action={updateBlogPostComment.bind(null, postId, comment.id, slug)}
                              submit="Save comment"
                            >
                              <label>
                                Comment
                                <textarea
                                  name="content"
                                  rows={4}
                                  maxLength={2000}
                                  required={!comment.hasPhoto}
                                  defaultValue={comment.content}
                                />
                              </label>
                            </ActionForm>
                          </EditButton>
                        )}
                        <DeleteButton
                          action={deleteBlogPostComment.bind(null, postId, comment.id, slug)}
                          what="comment"
                        />
                      </div>
                    )}
                  </header>
                  {comment.content && <p>{comment.content}</p>}
                  {comment.hasPhoto && (
                    <img
                      className="blog-comment-photo"
                      src={`/dashboard/blog/posts/comments/${postId}/${comment.id}/photo`}
                      alt={`Photo reply from ${comment.authorName}`}
                      loading="lazy"
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      <BlogPostReactions
        postId={postId}
        slug={slug}
        engagement={engagement}
        onMessageClick={() => dialogRef.current?.showModal()}
      />
      <dialog
        ref={dialogRef}
        className="blog-discussion-dialog"
        aria-labelledby="blog-discussion-dialog-title"
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const outside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (outside) dialogRef.current?.close();
        }}
      >
        <header className="blog-discussion-dialog-header">
          <h2 id="blog-discussion-dialog-title">Conversation</h2>
          <div className="blog-discussion-dialog-context">
            <strong title={postTitle}>{postTitle}</strong>
            {postExcerpt && <p title={postExcerpt}>{postExcerpt}</p>}
          </div>
          <button
            className="blog-discussion-dialog-close"
            type="button"
            aria-label="Close conversation"
            onClick={() => dialogRef.current?.close()}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>
        <BlogPostDiscussion
          postId={postId}
          slug={slug}
          commenterName={commenterName}
          onReplySubmitted={closeAfterReply}
        />
      </dialog>
    </>
  );
}
