import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { CreateReadingListItemDto } from './dto/create-reading-list-item.dto.js';
import { QueryReadingListDto } from './dto/query-reading-list.dto.js';
import { UpdateReadingListItemDto } from './dto/update-reading-list-item.dto.js';
import { ReadingListService } from './reading-list.service.js';

@Controller('reading-list')
export class ReadingListController {
  constructor(private readonly readingList: ReadingListService) {}

  @Get()
  findAll(@Query() query: QueryReadingListDto) {
    return this.readingList.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.readingList.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateReadingListItemDto) {
    return this.readingList.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateReadingListItemDto) {
    return this.readingList.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.readingList.remove(id);
  }
}
