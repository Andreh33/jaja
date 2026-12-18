'use client';
import Link from 'next/link';
import { useId, useRef, useState, type FormEvent } from 'react';
import { track } from '@vercel/analytics';
import {
  ArrowUpRight,
  Globe2,
  ShoppingBag,
  Search,
  MessagesSquare,
  Code2,
  Compass,
  Check,
  Copy,
} from 'lucide-react';
import { whatsappLink } from '@/lib/stripe-links';
import { projectInquiryMessage, type ProjectInquiry, type ProjectType } from '@/lib/project-inquiry';
import { measurementPath } from '@/lib/measurement';
import styles from './ProjectInquiryForm.module.css';

const choices = [
  {
    value: 'web',
    label: 'Página web',
    Icon: Globe2,
    sample: 'Tengo un estudio de arquitectura y quiero enseñar mis obras y recibir solicitudes de visita.',
  },
  {
    value: 'tienda',
    label: 'Tienda online',
    Icon: ShoppingBag,
    sample: 'Tengo una tienda de calzado. Quiero vender por tallas y ofrecer recogida en el local.',
  },
  {
    value: 'seo',
    label: 'SEO',
    Icon: Search,
    sample: 'Quiero que encuentren mi taller en Montijo. Mi web actual es…',
  },
  {
    value: 'ia',
    label: 'Asistente IA',
    Icon: MessagesSquare,
    sample: 'Recibo llamadas para pedir cita. ¿Podría el asistente consultar mi agenda?',
  },
  {
    value: 'medida',
    label: 'A medida',
    Icon: Code2,
    sample: 'Me gustaría que los clientes pudieran consultar en qué punto está su pedido.',
  },
  {
    value: 'otro',
    label: 'Necesito ayuda',
    Icon: Compass,
    sample: 'Tengo visitas a mi página, pero casi nadie pide información. Me gustaría saber qué pasa.',
  },
] as const;

export default function ProjectInquiryForm({ initialType = 'web' }: { initialType?: ProjectType }) {
  const id = useId();
  const [form, setForm] = useState<ProjectInquiry>({
    type: initialType,
    name: '',
    business: '',
    message: '',
  });
  const [prepared, setPrepared] = useState(false);
  const [copy, setCopy] = useState<'ready' | 'copied' | 'manual'>('ready');
  const revision = useRef(0);
  const direct = useRef<HTMLParagraphElement>(null);
  const update = <T extends keyof ProjectInquiry>(field: T, value: ProjectInquiry[T]) => {
    revision.current++;
    setPrepared(false);
    setCopy('ready');
    setForm((current) => ({ ...current, [field]: value }));
  };
  const sample = choices.find((c) => c.value === form.type)!.sample;
  const message = projectInquiryMessage(form);
  const href = whatsappLink(message);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const shortName = form.name.trim().length < 2,
      shortMessage = form.message.trim().length < 10;
    if (shortName || shortMessage) {
      const target = event.currentTarget.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        shortName ? '[data-name]' : 'textarea',
      );
      target?.setCustomValidity(
        shortName
          ? 'Escribe al menos dos caracteres de tu nombre.'
          : 'Cuéntanos un poco más sobre tu idea. Escribe al menos diez caracteres.',
      );
      target?.reportValidity();
      return;
    }
    setPrepared(true);
    const path = measurementPath(window.location.pathname);
    if (path) {
      try {
        track('contact_click', { channel: 'whatsapp', path, source: 'project_form' });
      } catch {
        /* El mensaje se puede preparar sin analítica. */
      }
    }
    window.open(href, '_blank', 'noopener,noreferrer');
    requestAnimationFrame(() => direct.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const copyMessage = async () => {
    const version = revision.current;
    try {
      await navigator.clipboard.writeText(message);
      if (version === revision.current) setCopy('copied');
    } catch {
      if (version === revision.current) setCopy('manual');
    }
  };
  return (
    <form
      data-project-inquiry
      className={styles.form}
      aria-label="Cuéntanos tu proyecto"
      onSubmit={onSubmit}
    >
      <fieldset className={styles.choices}>
        <legend>¿Qué necesitas?</legend>
        {choices.map(({ value, label, Icon }) => (
          <label key={value} className={styles.choice}>
            <input
              type="radio"
              name={id + '-project'}
              value={value}
              checked={form.type === value}
              onChange={() => update('type', value)}
            />
            <span>
              <Icon size={18} aria-hidden="true" />
              {label}
              {form.type === value && <Check size={15} strokeWidth={2.2} aria-hidden="true" />}
            </span>
          </label>
        ))}
      </fieldset>
      <div className={styles.fields}>
        <label htmlFor={id + '-name'}>
          Tu nombre
          <input
            id={id + '-name'}
            data-name
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            placeholder="Cómo te llamas"
            value={form.name}
            onChange={(event) => {
              event.target.setCustomValidity('');
              update('name', event.target.value);
            }}
          />
        </label>
        <label htmlFor={id + '-business'}>
          Tu negocio <small>(opcional)</small>
          <input
            id={id + '-business'}
            autoComplete="organization"
            maxLength={140}
            placeholder="Nombre del negocio"
            value={form.business}
            onChange={(event) => update('business', event.target.value)}
          />
        </label>
      </div>
      <label htmlFor={id + '-idea'}>
        Cuéntanos tu idea
        <textarea
          id={id + '-idea'}
          required
          minLength={10}
          maxLength={1800}
          rows={4}
          placeholder={'Por ejemplo, «' + sample + '»'}
          value={form.message}
          onChange={(event) => {
            event.target.setCustomValidity('');
            update('message', event.target.value);
          }}
        />
      </label>
      <button type="submit" className={'blue-button ' + styles.send}>
        Continuar por WhatsApp <ArrowUpRight size={18} aria-hidden="true" />
      </button>
      <p className={styles.note}>
        Revisa el texto en WhatsApp y confirma allí el envío. <Link href="/privacidad">Privacidad</Link>
      </p>
      {prepared && (
        <div className={styles.receipt}>
          <p ref={direct} role="status">
            {copy === 'copied' ? 'Mensaje copiado.' : 'Tu mensaje está preparado.'}
          </p>
          <a href={href} target="_blank" rel="noopener noreferrer">
            Abrir WhatsApp <ArrowUpRight size={15} />
          </a>
          <button type="button" onClick={copyMessage}>
            {copy === 'copied' ? <Check size={15} /> : <Copy size={15} />}Copiar el texto
          </button>
          {copy === 'manual' && (
            <textarea
              readOnly
              aria-label="Selecciona y copia el mensaje"
              onFocus={(event) => event.target.select()}
              value={message}
              rows={5}
            />
          )}
        </div>
      )}
    </form>
  );
}
