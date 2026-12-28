import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, RouterProvider } from 'react-router-dom';
import { EditorPage } from './editor/Editor';
import { Gallery } from './gallery/Gallery';
import { PlayerPage } from './player/Player';
import './styles.css';

const router = createBrowserRouter([
  { path: '/', element: <Gallery /> },
  { path: '/d/:id', element: <PlayerPage /> },
  { path: '/d/:id/edit', element: <EditorPage /> },
  {
    path: '*',
    element: (
      <div className="page">
        <p>Nothing here.</p>
        <Link to="/">← All decks</Link>
      </div>
    ),
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
