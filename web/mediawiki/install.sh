#!/bin/sh
# One-shot: installs MediaWiki into the database (if not done) and imports the test pages. Local test values only.
set -e
if [ ! -f /var/www/html/LocalSettings.php ]; then
  until php -r 'exit(@mysqli_connect("db", "wiki", getenv("DB_PASS"), "wiki") ? 0 : 1);'; do sleep 2; done   # the image has mysqli, not pdo_mysql
  php maintenance/run.php install --dbtype mysql --dbserver db --dbname wiki --dbuser wiki --dbpass "$DB_PASS" \
    --server http://mediawiki --scriptpath "" --lang en --pass "$ADMIN_PASS" "Lab Wiki" Admin
  cp LocalSettings.php /config/LocalSettings.php
fi
php maintenance/run.php importDump --conf /config/LocalSettings.php /seed/pages.xml
php maintenance/run.php rebuildrecentchanges --conf /config/LocalSettings.php
php maintenance/run.php createAndPromote --conf /config/LocalSettings.php --force Editor "$EDITOR_PASS"
echo "mediawiki ready"
