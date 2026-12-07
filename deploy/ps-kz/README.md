# Выкладка на ps.kz (Plesk, обычный PHP-хостинг)

1. `npm run build:pskz` — статический сайт появится в папке `out/`.
2. Содержимое `out/` + файлы из этой папки (`lead.php`, `.htaccess`) загрузить в `httpdocs`.
3. Один раз на хостинге создать `lead-config.php` по образцу `lead-config.example.php`
   (токен бота и **отрицательный** chat_id группы). Этот файл в репозиторий не коммитится.
4. Опционально при сборке: `NEXT_PUBLIC_YM_ID` (счётчик Яндекс.Метрики),
   `NEXT_PUBLIC_YANDEX_VERIFICATION`, `NEXT_PUBLIC_GOOGLE_VERIFICATION` (коды подтверждения сайта).
