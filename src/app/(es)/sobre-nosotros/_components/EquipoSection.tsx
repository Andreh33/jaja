import Image from 'next/image';
import { Plus } from 'lucide-react';
import { equipo } from '../_data/equipo';
import s from '../estudio.module.css';

const tarea: Record<string, string> = {
  fundadores:
    'En la primera conversación te preguntamos cómo llega la gente a tu negocio y qué suele pedirte. Con eso decidimos qué conviene enseñar en la primera pantalla y qué debería poder hacer el cliente desde el móvil.',
  'ivan-sanchez':
    'Iván coordina al equipo de promotores. Si llevas tiempo dándole vueltas a una web nueva, te ayuda a concretar por dónde empezar y qué puedes aprovechar de la que ya tienes.',
  'noelia-valle':
    'Noelia trabaja la identidad de marca y las redes sociales. Lleva más de quince años en ventas y marketing. Se fija en cómo te presentas, desde la foto de un producto hasta el tono de un mensaje.',
};

export default function EquipoSection() {
  return (
    <section className={s.team} id="equipo" aria-labelledby="equipo-title">
      <h2 id="equipo-title">
        Quién hace qué<span>.</span>
      </h2>
      {equipo.map((member, i) => (
        <article key={member.slug} id={member.slug} className={s.person}>
          <div className={s.photo}>
            <Image
              src={member.foto.src}
              width={member.foto.width}
              height={member.foto.height}
              sizes="(max-width: 720px) 25vw, 170px"
              alt={member.foto.alt}
            />
          </div>
          <div className={s.identity}>
            <p>
              0{i + 1} &nbsp; / &nbsp; {member.rol}
            </p>
            <h3>
              {member.esFundador ? (
                <>
                  <span id="andres-rubio">Andrés Rubio</span>
                  <br />
                  <span id="luis-grondona">Luis Grondona</span>
                </>
              ) : (
                member.nombre
              )}
            </h3>
          </div>
          <div className={s.detail}>
            <p>{tarea[member.slug]}</p>
            <details>
              <summary>
                {member.esFundador ? 'Nuestra historia' : 'Más sobre ' + member.nombre.split(' ')[0]}{' '}
                <Plus size={16} />
              </summary>
              <div className={s.expanded}>
                {member.lema && <blockquote>«{member.lema}»</blockquote>}
                {member.descripcion.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </details>
          </div>
        </article>
      ))}
    </section>
  );
}
