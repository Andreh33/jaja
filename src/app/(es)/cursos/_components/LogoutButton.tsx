'use client';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { changedSession } from './SessionSync';
import css from '../classroom.module.css';
export default function LogoutButton() {
  const [problem, setProblem] = useState(false);
  const logout = async () => {
    setProblem(false);
    try {
      const response = await fetch('/api/cursos/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) throw Error();
      // Drop previously visited private RSC pages from the client router cache.
      changedSession();
      window.location.replace('/cursos');
    } catch {
      setProblem(true);
    }
  };
  return (
    <button type="button" className={css.textLink} onClick={logout}>
      <LogOut size={15} /> {problem ? 'Reintentar salida' : 'Cambiar de perfil'}
    </button>
  );
}
