# TengriTrails: project plan

**Team:** ____  **Members:** Adil Zharas and Almat Bilyalov
**Repository:** ________________ (instructor added as collaborator)

## Application and target users
TengriTrails is a hiking guide for Kazakhstan. It is for local hikers and visitors who want to find a route that fits their level and to share their experience.

## User stories
1. As a visitor, I can browse trails with photos so that I can choose where to go.
2. As a visitor, I can search and filter trails by text, region and difficulty.
3. As a visitor, I can sort trails by rating, popularity, date, length or name.
4. As a visitor, I can see the current weather at a trail.
5. As a visitor, I can register and log in.
6. As a user, I can add, edit and delete my own trails and upload a photo.
7. As a user, I can write, view, edit and delete my review of a trail.
8. As a user, I can see my trails and reviews on my profile.
9. As an admin, I can edit or remove any trail or review.

## Database diagram
![Database diagram](database-diagram.png)

## Work split
| Member | Owns |
|---|---|
| Adil Zharas | Trail model, trail CRUD, search, sort, pagination, image upload, seed data |
| Almat Bilyalov | Review and User models, review CRUD, accounts and roles, REST API, weather |
