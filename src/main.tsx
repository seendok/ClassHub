import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { StoreProvider } from './lib/store'
import { DataProvider } from './lib/data'

createRoot(document.getElementById('root')!).render(
  <StoreProvider>
    <DataProvider>
      <App />
    </DataProvider>
  </StoreProvider>,
)
