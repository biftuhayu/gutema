import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateBookDto, UpdateBookDto } from './books.dto';
import { Book } from './book.entity';

function nullableText(value?: string | null) {
  return value?.trim() || null;
}

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(Book)
    private readonly books: Repository<Book>,
  ) {}

  findAll(): Promise<Book[]> {
    return this.books.find({ order: { title: 'ASC', id: 'ASC' } });
  }

  create(dto: CreateBookDto): Promise<Book> {
    return this.books.save(this.books.create({
      title: dto.title.trim(),
      author: dto.author.trim(),
      isbn: nullableText(dto.isbn),
      publisher: nullableText(dto.publisher),
      category: nullableText(dto.category),
      publishedYear: dto.publishedYear ?? null,
      boughtDate: dto.boughtDate ?? null,
      price: dto.price ?? null,
      quantity: dto.quantity,
      notes: nullableText(dto.notes),
    }));
  }

  async update(id: number, dto: UpdateBookDto): Promise<Book> {
    const book = await this.books.findOneBy({ id });
    if (!book) throw new NotFoundException('Book not found.');

    if (dto.title !== undefined) book.title = dto.title.trim();
    if (dto.author !== undefined) book.author = dto.author.trim();
    if (dto.isbn !== undefined) book.isbn = nullableText(dto.isbn);
    if (dto.publisher !== undefined) book.publisher = nullableText(dto.publisher);
    if (dto.category !== undefined) book.category = nullableText(dto.category);
    if (dto.publishedYear !== undefined) book.publishedYear = dto.publishedYear;
    if (dto.boughtDate !== undefined) book.boughtDate = dto.boughtDate;
    if (dto.price !== undefined) book.price = dto.price;
    if (dto.quantity !== undefined) book.quantity = dto.quantity;
    if (dto.notes !== undefined) book.notes = nullableText(dto.notes);
    return this.books.save(book);
  }

  async remove(id: number): Promise<{ deleted: true }> {
    const result = await this.books.delete(id);
    if (!result.affected) throw new NotFoundException('Book not found.');
    return { deleted: true };
  }
}
