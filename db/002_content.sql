INSERT INTO site_settings (key,value) VALUES
('club_name','ФК «Академия»'),('city','Энгельс'),('region','Саратовская область'),
('hero_title','АКАДЕМИЯ'),('hero_label','ФУТБОЛЬНЫЙ КЛУБ'),('hero_caption','Воспитываем характер. Развиваем мастерство.'),
('hero_image',''),('facility_image',''),('logo',''),
('phone','+7 (927) 134-44-49'),('telegram','https://t.me/fk_akademy_engels'),('email',''),
('address','Энгельс, ул. Менделеева, 17'),('map','https://2gis.ru/engels/firm/70000001065520204'),
('about_intro','Футбольный клуб из Энгельса. Команды академии участвуют в первенствах Саратовской области. В Энгельсе работает крытый манеж клуба.'),
('history','В октябре 2022 года сообщалось о завершении строительства крытого манежа у стадиона «Химик». Позднее манеж принимал игры зимних соревнований.'),
('mission','Воспитываем характер. Развиваем мастерство.'),('method',''),('ages',''),('achievements',''),
('competition','Команды Академии представлены в юношеских первенствах Саратовской области.'),
('join','Уточните у клуба, какие группы набирают игроков, и договоритесь о просмотре.'),
('privacy','Политика обработки персональных данных готовится к публикации. Связаться с клубом можно по телефону.'),
('operator',''),('form_enabled','false');

INSERT INTO tournament (slug,title,season,source_url,status,published_at) VALUES
('oblast-2015-2024','Первенство Саратовской области · 2015 г. р.','2024','https://football64.nagradion.ru/tournament38635/team/355420/players','published','2024-01-01');
INSERT INTO facility (slug,title,category,address,map_url,phone,summary,body,source_url,status,published_at) VALUES
('manezh','Футбольный манеж','arena','Энгельс, ул. Менделеева, 17','https://2gis.ru/engels/firm/70000001065520204','+7 (927) 134-44-49','Крытая футбольная площадка в Энгельсе.','Манеж принимал матчи зимнего первенства Саратовской области. Посещение можно согласовать по телефону.','https://2gis.ru/engels/firm/70000001065520204','published','2024-01-01');
INSERT INTO team (slug,title,age_group,season,summary,source_url,status,published_at) VALUES
('akademiya-2015-2024','Академия 2015','2015 г. р.','2024','Участник первенства Саратовской области среди юношеских команд.','https://football64.nagradion.ru/tournament38635/team/355420/players','published','2024-01-01'),
('akademiya-2010-2024','Академия 2010','2010 г. р.','2024','Календарь сезона опубликован на портале соревнований.','https://football64.nagradion.ru/tournament38629/team/355373/matches','published','2024-01-01'),
('akademiya-2014-2026','Академия 2014','2014 г. р.','2026','Команда участвовала в зимнем первенстве Саратовской области.','https://www.xn--c1aesfx9dc.xn--p1ai/news-line/104804-futbolisty-engelsskogo-starta-obygrali-sopernikov-v-matche-oblastnogo-pervenstva','published','2026-01-14');
INSERT INTO coach (slug,title,position,specialization,body,source_url,status,published_at) VALUES
('aleksandr-sapeta','Александр Сапета','Тренер','Подготовка юношеских команд','Тренировал команду «Академия» 2015–2016 г. р. на Кубке Губернатора Саратовской области.','https://www.xn--c1aesfx9dc.xn--p1ai/news-line/109085-engelsskie-komandy-zanyali-prizovye-mesta-v-igrakh-zonalnogo-etap-xxlv-oblastnogo-turnira-po-futbolu-sredi-dvorovykh-komand-na-kubok-gubernatora-saratovskoj-oblasti','published','2026-08-01');

INSERT INTO match (slug,title,team_id,tournament_id,venue,starts_at,score_for,score_against,category,source_url,status,published_at)
SELECT 'balakovo-2024','Балаково 2016',team.id,tournament.id,'Корд, Балаково','2024-09-08T12:00:00+04:00',29,0,'completed',team.source_url,'published','2024-09-08'
FROM team CROSS JOIN tournament WHERE team.slug='akademiya-2015-2024' AND tournament.slug='oblast-2015-2024';

INSERT INTO news (slug,title,category,summary,body,source_url,status,published_at) VALUES
('kubok-gubernatora-2026','«Академия» на Кубке Губернатора','tournaments','Команда 2015–2016 г. р. представила Энгельс на областном турнире.','Команда «Академия» 2015–2016 г. р. заняла первое место в своей возрастной категории на зональном этапе Кубка Губернатора Саратовской области и приняла участие в групповом этапе.','https://xn--c1aesfx9dc.xn--p1ai/news-line/109558-engelsskie-futbolisty-uspeshno-vystupili-v-gruppovom-etape-xxiv-oblastnogo-turnira-na-kubok-gubernatora-saratovskoj-oblasti','published','2026-09-07'),
('zimnee-pervenstvo-2026','Зимнее первенство в Энгельсе','matches','В манеже сыграли две команды академии.','В матче зимнего первенства Саратовской области «Академия 2014» выиграла у «Академии 2015/1» со счётом 4:2. Игра прошла в крытом манеже клуба.','https://www.xn--c1aesfx9dc.xn--p1ai/news-line/104804-futbolisty-engelsskogo-starta-obygrali-sopernikov-v-matche-oblastnogo-pervenstva','published','2026-01-14');

INSERT INTO news (slug,title,category,summary,body,status) VALUES
('primer-publikatsii','Тестовая публикация','club','Демонстрационная запись в черновиках.','Пример форматирования.

## Заголовок

- Первый пункт
- Второй пункт','draft');
