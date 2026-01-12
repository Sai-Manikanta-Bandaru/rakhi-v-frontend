# Frontend Project

A modern React application built with **Vite**, **Tailwind CSS**, and integrated with **Axios**, **React Router**, and **date-fns**.

## 🚀 Tech Stack

- **[Vite](https://vitejs.dev/)** - Next generation frontend build tool
- **[React](https://react.dev/)** - JavaScript UI library
- **[Tailwind CSS](https://tailwindcss.com/)** - Utility-first CSS framework
- **[Axios](https://axios-http.com/)** - Promise-based HTTP client
- **[React Router](https://reactrouter.com/)** - Client-side routing
- **[date-fns](https://date-fns.org/)** - Modern date utility library

## 📁 Project Structure

```
frontend/
├── public/              # Static assets
├── src/
│   ├── assets/         # Images and static files
│   ├── components/     # React components (add here)
│   ├── utils/          # Utility functions
│   │   ├── apiClient.js    # Axios HTTP client
│   │   └── dateUtils.js    # date-fns helpers
│   ├── router/         # Routing configuration
│   │   └── AppRouter.jsx   # React Router setup
│   ├── App.jsx         # Main App component
│   ├── App.css         # App styles
│   ├── index.css       # Global styles & Tailwind directives
│   └── main.jsx        # Entry point
├── .github/
│   └── copilot-instructions.md
├── index.html          # HTML entry point
├── package.json        # Dependencies and scripts
├── vite.config.js      # Vite configuration
├── tailwind.config.js  # Tailwind CSS configuration
├── postcss.config.js   # PostCSS configuration
└── README.md           # This file
```

## 🛠️ Development

### Prerequisites
- Node.js 16+ 
- npm or pnpm

### Installation

```bash
npm install
```

### Development Server

Start the development server with hot module replacement (HMR):

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

Creates an optimized production build in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## 📚 Using the Utilities

### HTTP Requests with Axios

```javascript
import apiClient from '@/utils/apiClient';

// GET request
const data = await apiClient.get('/endpoint');

// POST request
const response = await apiClient.post('/endpoint', { data });

// With error handling
try {
  const response = await apiClient.get('/data');
  console.log(response.data);
} catch (error) {
  console.error('Error:', error.message);
}
```

**Features:**
- Automatic Bearer token handling from localStorage
- Request/response interceptors
- Automatic 401 redirect to login
- Configurable base URL via `REACT_APP_API_URL`

### Date Utilities with date-fns

```javascript
import { 
  formatDate, 
  getDaysInMonth, 
  isDateToday,
  getCurrentMonthYear 
} from '@/utils/dateUtils';

// Format a date
const formatted = formatDate(new Date(), 'MMM dd, yyyy');

// Get all days in a month
const daysInMonth = getDaysInMonth(2024, 12);

// Check if date is today
const today = isDateToday(new Date());

// Get current month and year
const { year, month } = getCurrentMonthYear();
```

### Routing with React Router

Update [src/router/AppRouter.jsx](src/router/AppRouter.jsx) to add new routes:

```javascript
<Routes>
  <Route path="/" element={<Home />} />
  <Route path="/about" element={<About />} />
  <Route path="/dashboard" element={<Dashboard />} />
</Routes>
```

Then update [src/main.jsx](src/main.jsx) to use the router:

```javascript
import { AppRouter } from './router/AppRouter'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppRouter />
  </StrictMode>,
)
```

## 🎨 Styling with Tailwind CSS

Use Tailwind utility classes directly in your components:

```jsx
<div className="flex items-center justify-between p-4 bg-blue-600 rounded-lg">
  <h1 className="text-xl font-bold text-white">Welcome</h1>
  <button className="px-4 py-2 bg-white text-blue-600 rounded hover:bg-gray-100">
    Click me
  </button>
</div>
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```
VITE_API_URL=http://localhost:3000/api
```

Access in code using `import.meta.env.VITE_API_URL`

### Tailwind Configuration

Customize Tailwind in [tailwind.config.js](tailwind.config.js):

```javascript
theme: {
  extend: {
    colors: {
      primary: '#your-color',
    },
  },
}
```

## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run linter (if configured)

## 🚢 Deployment

The `dist/` folder is ready to be deployed. Common deployment platforms:

- [Vercel](https://vercel.com/)
- [Netlify](https://netlify.com/)
- [GitHub Pages](https://pages.github.com/)
- [AWS S3 + CloudFront](https://aws.amazon.com/s3/)

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.
