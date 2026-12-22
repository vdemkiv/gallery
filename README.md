# Gallery rooms

A walkable 3D museum for the photography series of Volodymyr Demkiv: 24 projects on six floors. Open index.html.
Built with three.js r128. rooms.js is the shared engine, kit.js builds walls, floors and light, museum.js is the building (galleries, corridor, windows, stair, Rooms menu), and floors.js lists what hangs in which room.

Each project has its own page. It opens the museum in that project's room.

Search: page titles, descriptions, social cards, structured data and the readable text for each room come from seo/rooms.json. After changing it or regenerating pages, run `python3 seo/apply.py`. It also rewrites sitemap.xml and robots.txt. Canonical domain: https://gallery.volodymyrdemkiv.com/
