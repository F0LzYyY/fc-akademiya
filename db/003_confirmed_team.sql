INSERT INTO team (slug,title,age_group,season,summary,awards,source_url,status,published_at) VALUES
('akademiya-2015-2016-2026','Академия 2015–2016','2015–2016 г. р.','2026','Команда представляла Энгельс на Кубке Губернатора Саратовской области.','Первое место на зональном этапе Кубка Губернатора в своей возрастной категории.','https://www.xn--c1aesfx9dc.xn--p1ai/news-line/109085-engelsskie-komandy-zanyali-prizovye-mesta-v-igrakh-zonalnogo-etap-xxlv-oblastnogo-turnira-po-futbolu-sredi-dvorovykh-komand-na-kubok-gubernatora-saratovskoj-oblasti','published','2026-09-07');

INSERT INTO team_coach (team_id,coach_id)
SELECT team.id,coach.id FROM team CROSS JOIN coach
WHERE team.slug='akademiya-2015-2016-2026' AND coach.slug='aleksandr-sapeta';
