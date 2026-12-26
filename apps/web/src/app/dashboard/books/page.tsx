import type { Book } from '@app/types';
import { api, getMe } from '@/lib/api';
import { BooksTable } from './BooksTable';

export default async function BooksPage() {
  const [me, books] = await Promise.all([
    getMe(),
    api<Book[]>('/books'),
  ]);

  return (
    <>
      <header className="page-heading books-page-heading">
        <div>
          <h2>Book</h2>
          <p className="page-subtitle">Manage the shared book collection and inventory.</p>
        </div>
      </header>
      <BooksTable books={books} canManage={me.role === 'admin'} />
    </>
  );
}
