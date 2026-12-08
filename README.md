# BinGo

> Waste sorting and disposal guidance in English for international students and foreign residents in Seoul.

BinGo helps users search for waste items, understand how to prepare them for disposal, and find available guidance for their Seoul district. Users can search in English, browse categories, or upload a photo and choose from suggested items.

**Latest release:** [v1.0.0](https://github.com/TeamE-project-homepage/teamE-project-homepage/releases/tag/v1.0.0)

## Live Demo

[Open BinGo](https://teame-project-homepage.github.io/teamE-project-homepage/)

The backend may take some time to wake up after inactivity.
The team observed approximately 30–60 seconds for photo recognition requests after idle periods. If a request fails, follow the retry guidance on screen.

## Features

- Search for waste items in English and browse by category.
- View item photos, disposal classifications, preparation steps, and checklists.
- Select and confirm a Seoul district to view available local disposal rules.
- Upload a JPEG or PNG photo and review suggested items.
- Sign up, log in, and save disposal guides.
- View and delete recent text and photo searches.

## How to Use

1. Open the live demo.
2. Select your Seoul district and press **Confirm district**.
3. Search for an item or browse a category.
4. Open the item to read its disposal guide and available district rules.
5. Alternatively, upload a photo and select the matching item from the suggestions.
6. Log in to save guides and manage recent searches.

## Screenshots

<img width="279" height="597" alt="image" src="https://github.com/user-attachments/assets/2245081d-6efc-4d86-84c8-d1ca0238115a" />
<img width="278" height="600" alt="image" src="https://github.com/user-attachments/assets/7911bcb5-6b41-4377-b542-6af3f45422fe" />


## Tech Stack

| Area | Technologies |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA |
| Database and authentication | PostgreSQL, Supabase Auth |
| Photo recognition | Python, FastAPI, OpenCLIP |
| Deployment | GitHub Pages, Render, Google Cloud Run |
| Browser tests | Playwright |

## Run the Frontend Locally

This is the quickest way to run the interface.
It uses the deployed backend and requires an internet connection.

### Requirements

- Git
- Python 3
- A modern web browser

### Steps

Clone the repository and use the main branch:

```bash
git clone https://github.com/TeamE-project-homepage/teamE-project-homepage.git
cd teamE-project-homepage
git switch main
```

Start a static web server from the repository root:

```bash
python -m http.server 5500 --directory frontend
```

On Windows, if `python` is not available, try:

```powershell
py -m http.server 5500 --directory frontend
```

Open:

http://localhost:5500

Keep the terminal open while using the site.
Press Ctrl+C to stop the server.

The frontend API address is configured in `frontend/js/api.js`.
Local requests use port 5500, which is included in the backend's example CORS configuration.

## Backend and Recognition Development

Running your own backend requires Java 21, a PostgreSQL database, Supabase configuration, and application data.

- Use `backend/.env.example` as a template for `backend/.env`.
- Supply your own database connection values and Supabase project URL.
- Data definitions and collection notes are available in [docs/data](docs/data/README.md).
- Configure the recognition service URL, or use the documented mock mode.
- If using a local backend, update `API_BASE_URL` in `frontend/js/api.js` and configure the allowed frontend origin.
- For a separate Supabase project, also configure the frontend project URL and publishable key in `frontend/js/auth.js`.
- Do not commit database passwords, secret keys, or the `.env` file.

From the `backend` directory, start the application:

macOS / Linux:

```bash
./gradlew bootRun
```

Windows PowerShell:

```powershell
.\gradlew.bat bootRun
```

The backend uses port 8080 by default.
An empty database does not provide the collected disposal guidance automatically.

See [ai/README.md](ai/README.md) for recognition server setup, evaluation results, and tests. Set `RECOGNITION_URL` to the actual address and port of the recognition server.

## Tests

### Backend

From the `backend` directory:

```bash
./gradlew test
```

On Windows:

```powershell
.\gradlew.bat test
```

### Browser Tests

From the repository root:

```bash
cd e2e
npm ci
npx playwright install chromium
npm test
```

Browser tests require Node.js and npm and use the deployed backend.
See [e2e/README.md](e2e/README.md) for details.

## Limitations

- Guidance covers the items and Seoul district information collected by the team.
- Some district rules are incomplete or depend on the address, building, or local collection arrangements.
- Appliances and reusable clothing use separate collection guidance rather than the regular recycling schedule.
- Photo recognition can be incorrect. Review the suggestions and confirm the item before following its guide.
- When information is unavailable or uncertain, check the district office or the relevant collection service.

## Repository Structure

| Directory | Contents |
| --- | --- |
| `frontend/` | Web pages, styles, scripts, and images |
| `backend/` | Spring Boot API and tests |
| `ai/` | Photo recognition server and evaluation tools |
| `docs/data/` | Collected disposal data and schema documentation |
| `e2e/` | Playwright browser tests |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branch naming, issue labels, commit conventions, and pull request guidelines.

- Create a working branch from `develop`.
- Open a pull request targeting `develop`.
- Obtain approval from at least one team member other than the author before merging.
- Integrate a tested release into `main` through a pull request.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release changes.

## License

The original source code in this repository is licensed under the
[MIT License](LICENSE).

Third-party images, datasets, libraries, and model weights remain subject
to their respective licenses and terms.

See [image credits](frontend/images/items/CREDITS.md) for image attribution.
