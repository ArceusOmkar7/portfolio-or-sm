export interface Project {
  slug: string
  name: string
  description: string
  images: string[]
  tags: string[]
  type: "ML" | "Backend" | "OSS" | "Full Stack" | "Big Data" | "Agents" | "AIoT"
  period?: string // from the master resume
  team?: string
  url?: string
  github?: string
  problem: string
  what: string
  techDecisions: string
  results: string
}

// Ordered most recent first.
const projects: Project[] = [
  {
    slug: "teamsheet",
    name: "Teamsheet",
    description:
      "Premier League forecasting app: match probabilities, projected lineups and player impact, live on the web.",
    images: [
      "/images/projects/teamsheet/expected-xi.jpg",
      "/images/projects/teamsheet/shot-map.jpg",
      "/images/projects/teamsheet/match-benchmark.png",
      "/images/projects/teamsheet/player-evaluation.png",
    ],
    tags: ["Python", "LightGBM", "PyTorch", "FastAPI", "React", "TypeScript", "SQLite", "GCP"],
    type: "ML",
    period: "Aug – Nov 2026",
    team: "Solo",
    url: "https://teamsheet.omkarmahindrakar.tech/",
    github: "https://github.com/ArceusOmkar7/Teamsheet",
    problem:
      "Most football prediction sites show a single number with no explanation, and most hobby models are tested on the same games they were tuned on. I wanted a forecast I could actually trust: honest evaluation, clear inputs, and a lineup view that explains who is likely to play.",
    what:
      "A solo project, planned, built and deployed end to end. Python ingestion combines 21 seasons of results and odds (7,980 matches) with Understat, FotMob and FPL player and squad data. A Poisson score model driven by odds-derived Elo and shots-on-target Elo produces win/draw/loss and score probabilities. A LightGBM player-selection model predicts whether each player starts, comes off the bench or doesn't appear, then picks a formation-constrained XI. FastAPI serves it all to a React + TypeScript interface with a predictor, fixtures, a data explorer and benchmarks.",
    techDecisions:
      "Chronological folds, leakage checks and bootstrap intervals instead of random splits, since football data leaks the future very easily. I ran 24 experiment specifications, built up by trial and error, comparing LightGBM ensembles, TabPFN, a PyTorch ordinal network and rating-based models. The simpler Poisson score model won over the heavier ensemble, so that is what ships. Deployed on a GCP VM behind Nginx and Cloudflare, with SQLite as the store because the data is small and read-heavy.",
    results:
      "On all 380 games of 2025/26 (a retrospective check, not an untouched holdout), the score model reached 1.020 win/draw/loss log loss vs 1.040 for my earlier ensemble. Bookmaker odds still sit slightly ahead at 1.0185, so there is no claimed market edge. The player-selection model scored 0.536 log loss vs 0.740 for recent-form rates across 23,347 player-match candidates, with 80.2% starter recall in formation-constrained lineups. The site draws about 2,000 visitors a month (Cloudflare analytics).",
  },
  {
    slug: "cadence",
    name: "Cadence",
    description:
      "AIoT sensor glove for table tennis: classifies strokes live in the browser and doubles as a game controller.",
    images: [
      "/images/projects/cadence/live-classification.png",
      "/images/projects/cadence/recording.png",
      "/images/projects/cadence/table-tennis-game.png",
      "/images/projects/cadence/wiring-diagram.png",
      "/images/projects/cadence/confusion-matrix.png",
    ],
    tags: ["C++", "ESP8266", "PlatformIO", "Node.js", "TypeScript", "Three.js", "XGBoost"],
    type: "AIoT",
    period: "Oct – Nov 2026",
    team: "Team of 4",
    github: "https://github.com/ArceusOmkar7/Cadence",
    problem:
      "Table tennis coaching relies on someone watching your strokes. Cameras need good angles and lighting; a sensor on the hand sees the stroke directly. For our AIoT course we wanted a glove that recognises what stroke you just played, with no cloud in the loop.",
    what:
      "A team of four built the glove; I wrote all of its software. An ESP8266 reads a 6-axis IMU at 200 Hz, five flex sensors and a palm force sensor over I2C. My C++ firmware filters orientation and sends timestamped records over Wi-Fi UDP to a Node.js relay, which forwards them to a TypeScript app for calibration, labelled recording and review. An XGBoost model classifies strokes (forehand drive, backhand drive, smash, push, none) from 93 sensor features, and a Three.js rally game is played with the glove.",
    techDecisions:
      "UDP instead of WebSockets for the sensor stream: in a 5-minute test UDP lost 0.2% of records against 6-7% over WebSockets. The trained model runs in the browser through a small TypeScript tree evaluator, so live feedback needs no server or cloud call. Cross-validation leaves out whole recording sets rather than random windows, so the score isn't inflated by near-duplicate samples.",
    results:
      "80.5% accuracy and 0.765 macro F1 under leave-one-set-out cross-validation across 19 recording sets. All data comes from one player, so it hasn't been shown to generalise across players yet.",
  },
  {
    slug: "sourcehunt",
    name: "SourceHunt",
    description:
      "Two AI agents that find manufacturers in an Indian city and check their certificate claims against public registries.",
    images: [
      "/images/projects/sourcehunt/results.jpg",
      "/images/projects/sourcehunt/recommendation.jpg",
      "/images/projects/sourcehunt/search-progress.jpg",
    ],
    tags: ["Python", "FastAPI", "LangGraph", "Exa", "Ollama"],
    type: "Agents",
    period: "Nov 2026",
    team: "Two-person",
    github: "https://github.com/ArceusOmkar7/SourceHunt",
    problem:
      "A buyer looking for, say, steel rods in Vadodara finds dozens of suppliers who all claim ISO certificates and lab accreditations. Checking which claims are real means visiting several government and accreditation websites by hand before even asking for a quote.",
    what:
      "A two-person project that grew out of our Intellithon hackathon tool (top 3). I worked on the agents and on the backend scraping and ingestion of supplier website data. A discovery agent searches with Exa and reads each supplier's own site; a certification agent checks the claims against NABCB, NABL, IAF and BIS sources. Every fact is labelled verified, claimed, inferred or unknown, and the app recommends a supplier with its warnings and drafts a quote request.",
    techDecisions:
      "The LLM never decides the ranking: suppliers are scored by fixed rules (location, capability match, certificates), so the same input gives the same order, and the LLM only explains the pick from saved facts. Extraction throws away any certificate number or issuer that doesn't appear in the page text. Runs on a local model (Qwen via Ollama) with a plain-text fallback when the model is down. Capacity, lead time and price are never guessed; they stay unknown until the supplier replies.",
    results:
      "Works end to end for Indian cities: search, automatic certificate checks where a public source allows it, manual IAF checks with saved notes, and email/call links built from the supplier's own contact details. It's a local prototype, not a hosted service.",
  },
  {
    slug: "mlops-telco-churn",
    name: "MLOps Pipeline (Telco Churn)",
    description:
      "Production-grade, end-to-end MLOps pipeline for customer churn — every stage of the ML lifecycle wired together, not just a notebook.",
    images: [
      "/images/projects/telco-churn/prefect_pipeline_dashboard.png",
      "/images/projects/telco-churn/mlflow_runs.png",
      "/images/projects/telco-churn/mlflow_run_overview.png",
      "/images/projects/telco-churn/mlflow_run_artifact_cm.png",
    ],
    tags: ["Python", "Prefect", "MLflow", "Evidently", "FastAPI", "scikit-learn"],
    type: "ML",
    period: "Jun 2026",
    team: "Solo",
    github: "https://github.com/ArceusOmkar7/telco-churn-pipeline",
    problem:
      "Most churn-prediction demos stop at a Jupyter notebook with a decent AUC. The real gap is everything around the model: no experiment tracking, no automated quality gate before deploying, no way to know when the model has gone stale, and no repeatable retrain path once new data shows up.",
    what:
      "A full MLOps pipeline — ingest (Kaggle download via kagglehub with schema/null/class-balance checks) → preprocess (encoding, scaling, stratified split, reference batch saved for drift baselines) → train (RandomForestClassifier with MLflow autologging) → evaluate (accuracy/F1/AUC computed independently as a quality gate, confusion matrix logged) → register (promoted to the MLflow Model Registry under a 'production' alias only if the gate passes) → serve (FastAPI /predict + /health, loading model and preprocessor together from the registry) → monitor (Evidently drift detection comparing a fixed reference batch against simulated production traffic) → auto-retrain if drift is flagged. Every step is wrapped as a Prefect task, so the whole thing runs as one orchestrated flow with retries and a visual dashboard.",
    techDecisions:
      "MLflow Model Registry using aliases (e.g. @production) instead of the deprecated stage-based API — cleaner promotion logic with no stage-lifecycle bookkeeping. Preprocessor is logged as an artifact inside the same MLflow run as the model, and the serving API pulls both from that same run_id — guarantees the API never loads a model paired with the wrong preprocessor. Evidently v0.7 requires wrapping data in Dataset.from_pandas() + an explicit DataDefinition instead of the old ColumnMapping, otherwise it silently tries to run NLP-style drift tests on numeric columns. A hard quality gate (accuracy ≥ 0.70, weighted F1 ≥ 0.65, AUC ≥ 0.75) blocks registration — retraining can never silently promote a worse model.",
    results:
      "Runs on the Kaggle Telco Customer Churn dataset (7,043 rows, 21 features, ~73/27 class split) handled via stratified splits and weighted F1. Full pipeline orchestrated by Prefect with automatic retries on flaky steps; CI runs 3 fully-mocked tests on every push with zero external dependencies (no live MLflow server, Kaggle credentials, or data files needed).",
  },
  {
    slug: "gniem",
    name: "GNIEM",
    description:
      "Global News Intelligence & Event Monitoring - a geopolitical dashboard built on GDELT, one place for every event.",
    images: [
      "/images/projects/gniem/dashboard-1.png",
      "/images/projects/gniem/dashboard-2.png",
      "/images/projects/gniem/events-map.png",
      "/images/projects/gniem/gniem-min-arch.png",
      "/images/projects/gniem/sidebar-1.png",
      "/images/projects/gniem/sidebar-2.png",
    ],
    tags: ["Python", "TypeScript", "DuckDB", "BigQuery", "FastAPI", "React"],
    type: "Big Data",
    period: "Feb – May 2026",
    team: "Team",
    github: "https://github.com/ArceusOmkar7/gniem",
    problem:
      "News and events are scattered all over various sources, credibility and factualness of news is hard to believe. One source might say one thing and other something else about the same event, biases of the news provider might hinder with your research.",
    what:
      "Here comes GNIEM, we gather events all across the world with the help of GDELT dataset and present to you. A hybrid OLAP dashboard that splits GDELT data into two tiers: a hot tier (last 90 days) ingested via daily BigQuery batch pulls plus 15-minute streaming fetches, stored as Parquet and queried in-process with DuckDB for low latency; and a cold tier (historical, >90 days) that stays in BigQuery behind a routing engine. On top of that sits an ML layer — Prophet for 30-day forecasts of conflict-event volume, IsolationForest for anomaly/'black swan' detection, TF-IDF + K-Means to cluster raw CAMEO event codes into readable themes, and a nightly Llama 3 (via Groq) pass that generates written regional briefings. The frontend is a React 19 + TypeScript + Vite bento-grid dashboard with Mapbox GL JS heatmaps, Wikipedia entity enrichment, and on-demand article scraping via Jina AI Reader.",
    techDecisions:
      "DuckDB in-process over a hosted OLAP DB for the hot tier — Parquet + DuckDB gives fast analytical scans without running a database server. BigQuery is only touched for cold-tier historical queries, and even then every call goes through column pruning, SQLDATE partition filters, and a dry-run byte-estimate check before executing, capped at ~2GB scanned per query — necessary guardrails to keep this runnable on a personal GCP budget. TF-IDF + K-Means over heavier embedding-based clustering for the theme grouping, since it runs on a nightly schedule and needs to stay cheap, not real-time. Supercronic instead of full cron/Kubernetes for scheduling, since the whole stack ships as Docker Compose.",
    results:
      "Ships as a self-contained Docker Compose stack (FastAPI backend, Nginx-served frontend, cron scheduler container). Hot tier refreshes every 15 minutes; nightly jobs regenerate anomaly flags and AI-written regional briefings automatically without manual intervention.",
  },
  {
    slug: "salvus",
    name: "SALVUS",
    description:
      "Real-time safety monitor that turns ordinary CCTV or webcam feeds into live alerts for falls, fights, weapons, fire and silent help signals.",
    images: [],
    tags: ["Python", "Flask-SocketIO", "YOLOv8", "MediaPipe", "OpenCV", "React"],
    type: "ML",
    period: "Sept 2025 – May 2026",
    team: "Team of 4",
    problem:
      "CCTV cameras are everywhere, but they only record. Someone has to be watching, and usually the footage is reviewed after the harm is done. A person who collapses, or someone who can't shout for help, can go unnoticed in a space full of cameras.",
    what:
      "A team of four built SALVUS at ACM Hackathon 2025, where it placed in the top 5; I worked on the core backend, the ML pipeline and the system architecture. It detects falls from body posture and speed of descent, weapons and fire with YOLOv8 models, fights from multi-person pose, and two silent distress signals: crossed hands above the head and the ASL help sign (MediaPipe hand tracking). The team kept improving it after the hackathon, adding a React dashboard and image/video upload analysis.",
    techDecisions:
      "The Flask-SocketIO backend streams several cameras at once over WebSockets, each in its own green thread with its own alert state, so an alert on one camera never leaks into another. Fight detection uses YOLOv8-pose keypoints to track people across frames and flag fast wrist motion between people standing close together, instead of training a separate action-recognition model. Users can switch between MediaPipe (lighter) and YOLOv8 (more accurate) on the fly.",
    results:
      "Runs live on multiple webcam streams with colour-coded, timestamped alerts, and also analyses uploaded images and videos. We didn't run a formal accuracy or FPS benchmark, so I don't quote one.",
  },
  {
    slug: "vizzy",
    name: "Vizzy",
    description:
      "Streamlit-powered data visualization and cleaning dashboard with automated quality scoring and Gemini LLM-powered business insights.",
    images: [
      "/images/projects/vizzy/analysis-dashboard.png",
      "/images/projects/vizzy/main-interface.png",
      "/images/projects/vizzy/data-quality.png",
      "/images/projects/vizzy/distribution-analysis.png",
      "/images/projects/vizzy/ai-insights.png",
      "/images/projects/vizzy/preprocessing.png",
    ],
    tags: ["Python", "Streamlit", "Pandas", "Plotly", "Seaborn", "Gemini API"],
    type: "ML",
    period: "Mar 2026",
    github: "https://github.com/ArceusOmkar7/Vizzy",
    problem:
      "Data scientists and analysts spend a significant amount of time performing repetitive exploratory data analysis (EDA), checking null counts, writing boilerplate plotting code, and cleaning dirty datasets. Existing profiling tools are either static and slow, or lock qualitative business summaries behind proprietary, paid web applications.",
    what:
      "An interactive EDA and preprocessing dashboard that provides a structured, visually rich overview of any tabular dataset (CSV or Excel). It computes a 5-dimension Data Quality Score (Completeness, Consistency, Accuracy, Uniqueness, Validity) using an internal metrics engine. Vizzy displays auto-generated, copy-pasteable Python code snippets for 8 preprocessing scenarios (such as handling missing values, scaling, encoding, and memory optimization) and connects to Google's Gemini API to produce context-aware regional/business insights and summaries.",
    techDecisions:
      "Utilized Streamlit for UI rapid prototyping but implemented state-management helper functions in session state to maintain interactive navigation without encountering full-page tab resets. Paired Plotly with Matplotlib and Seaborn, employing interactive Plotly components for metric gauges and distribution charts while rendering complex subplots (such as multivariate correlation networks and missing data patterns) using static Seaborn heatmaps to optimize render times.",
    results:
      "Allows instant multi-tab analytics on CSV and Excel uploads. The application outputs data health summaries graded on an A-F scale, visualizes null-correlation patterns, highlights detected outlier limits, generates customized cleaning scripts, and prepares downloadable issue reports alongside synthesized Gemini summaries.",
  },
  {
    slug: "atlas",
    name: "Atlas",
    description:
      "Geographical memory journal mobile app that lets users map, tag, and preserve personal life events with automated weather logging.",
    images: [
      "/images/projects/atlas/homepage.jpg",
      "/images/projects/atlas/memories_list_page.jpg",
      "/images/projects/atlas/search_page.jpg",
      "/images/projects/atlas/sidemenu_page.jpg",
    ],
    tags: ["React Native", "Expo", "TypeScript", "Supabase", "Tailwind CSS", "PostgreSQL"],
    type: "Full Stack",
    github: "https://github.com/ArceusOmkar7/Atlas",
    problem:
      "Traditional journal entries and photos are typically categorized by date alone, yet personal milestones are fundamentally tied to physical spaces. Existing journal solutions lack geographical integration, whereas map applications omit private storytelling features such as image galleries, customized tags, and local environmental context.",
    what:
      "A cross-platform React Native mobile application built on Expo and TypeScript that allows users to geographically record, search, and navigate their memories. Powered by Supabase for authentication, relational PostgreSQL tables, and bucket-based image storage. Each logged memory contains custom tags (capped at 5), coordinates, a description, and historic local weather metrics (temperature, condition, and humidity) retrieved via the OpenWeather API at the time of creation.",
    techDecisions:
      "Adopted Supabase to handle relational queries and client authentication, and configured row-level security (RLS) policies for user isolation. Applied NativeWind (Tailwind CSS) to share a styling scheme across screens. Optimized media bandwidth by configuring on-the-fly image transformations via Supabase Storage, requesting compressed thumbnails for list cards and fetching raw high-resolution files only on-demand within full-screen modal overlays. Integrated Expo Location to query GPS data, fallback-geocoding coordinates through the Google Places API.",
    results:
      "Features a fully complete mobile flow containing JWT-based user authentication, drawer-navigation menus, real-time Google Maps marker positioning categorized by tag colors, and a memory calendar displaying historical timelines. The application supports direct camera capture, gallery selection, tag creations, and multi-filter search capabilities.",
  },
]

export function getAllProjects(): Project[] {
  return projects
}

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}

export function getAllProjectSlugs(): string[] {
  return projects.map((p) => p.slug)
}
