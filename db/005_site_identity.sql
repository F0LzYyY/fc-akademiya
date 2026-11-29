INSERT INTO site_settings (key,value) VALUES
('brand_primary','#006024'),('brand_dark','#16140f'),('brand_accent','#ffffff'),
('home_title','ФК «Академия»'),('home_feature',''),('home_feature_label','Главная новость'),
('home_news_title','Клубные новости'),('home_matches_title','Матч-центр'),
('home_board_title','Информационный стенд'),('home_board_caption','Расписание тренировок и объявления для игроков и родителей.'),
('cta_label','Записаться на просмотр'),('contacts_join_title','Запись на просмотр'),
('history_source','https://saratov.aif.ru/sport/v_engelse_zavershaetsya_stroitelstvo_akademii_futbola'),
('competition_source','https://football64.nagradion.ru/')
ON CONFLICT (key) DO NOTHING;
