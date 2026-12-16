#!/bin/sh
# Production build with the search index, served at http://localhost:3000.
# (`hugo server` has no search: the index is built from the finished site.)
set -e
hugo --gc --minify
npx -y pagefind@1.6.0 --site public
echo "Serving at http://localhost:3000"
python3 -m http.server 3000 --directory public
