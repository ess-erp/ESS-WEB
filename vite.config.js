import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: [
      // Every `import DataTable from "react-data-table-component"` gets the wrapper that shows person names
      // in title case (GlobalFunction/TextFormat.js). The wrapper itself imports the library's dist file directly.
      {
        find: /^react-data-table-component$/,
        replacement: fileURLToPath(new URL('./src/components/SharedComponents/TitleCaseDataTable.jsx', import.meta.url)),
      },
    ],
  },
  server: {
    allowedHosts: true, // <-- Add this line
  },
})
