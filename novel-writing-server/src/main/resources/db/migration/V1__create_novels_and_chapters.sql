create table novels (
    id varchar(36) primary key,
    title varchar(200) not null,
    description text null,
    category varchar(80) null,
    stage varchar(32) not null,
    target_words int not null default 50000,
    created_at datetime(3) not null,
    updated_at datetime(3) not null
);

create table chapters (
    id varchar(36) primary key,
    novel_id varchar(36) not null,
    chapter_number int not null,
    title varchar(200) not null,
    content_json longtext not null,
    word_count int not null default 0,
    summary text null,
    outline_node_id varchar(36) null,
    created_at datetime(3) not null,
    updated_at datetime(3) not null,
    constraint fk_chapters_novel
        foreign key (novel_id) references novels (id)
        on delete cascade,
    constraint uk_chapters_novel_number
        unique (novel_id, chapter_number)
);

create index idx_chapters_novel_id on chapters (novel_id);
