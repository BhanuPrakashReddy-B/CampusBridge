import { Copy, BookOpen, ShieldCheck, Info, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function AIMessage({ message }) {
    const isUser = message.role === 'user';
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(message.content);
            toast.success('Copied');
        } catch {
            toast.error('Unable to copy');
        }
    };
    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
            <article className={`min-w-0 break-words rounded-2xl border px-4 py-3 text-white ${isUser ? 'ai-user-message max-w-[90%] border-blue-400/40' : 'ai-answer-message w-full border-emerald-400/30'}`} style={{ background: isUser ? 'linear-gradient(135deg,#1e40af,#1e3a8a)' : 'linear-gradient(135deg,#064e3b,#123b3a)', paddingBlock: '12px' }}>
                {isUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <>
                    <div className="mb-2 flex items-start justify-between gap-2"><p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-cyan-200">{message.grounded ? <ShieldCheck size={14}/> : <Info size={14}/>} {message.grounded ? 'Source-grounded response' : 'Not source-grounded'}{message.status === 'partial' ? ' · Partial answer' : ''}</p>
                    <button type="button" onClick={copy} aria-label="Copy response" title="Copy response" className="shrink-0 rounded-lg border border-emerald-300/60 bg-emerald-700 p-2 text-white hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-emerald-300"><Copy size={16}/></button></div>
                    <div className="leading-relaxed space-y-4 [&_p]:my-3 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-5 [&_pre]:overflow-x-auto [&_pre]:bg-black/40 [&_pre]:border [&_pre]:border-white/10 [&_h1]:text-xl [&_h2]:text-lg [&_h3]:font-bold [&_h2]:font-bold [&_strong]:text-white [&_a]:text-cyan-200 [&_pre]:p-3 [&_pre]:rounded-lg [&_a]:underline [&_table]:text-sm [&_th]:p-2 [&_td]:p-2 overflow-x-auto">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ img: () => null }}>{message.content}</ReactMarkdown>
                    </div>
                    {!!message.citations?.length && <div className="mt-4 ai-sources rounded-2xl p-3 space-y-2">
                        <p className="font-semibold text-sm flex items-center gap-2 text-cyan-200"><BookOpen size={17}/> Sources</p>
                        {message.citations.map((source, index) => {
                            const label = `[${source.number}] ${source.title}${source.page ? ` · Page ${source.page}` : ''}`;
                            const path = source.citationPath;
                            return <div key={index} className="text-sm break-words rounded-lg bg-black/20 p-2">
                                {/^\/(experiences|questions)\/[a-f0-9]{24}(#answer-[a-f0-9]{24})?$/i.test(path || '') ? <Link className="text-primary-text underline" to={path}>{label}</Link> : /^https:\/\//i.test(source.url || '') ? <a className="text-primary-text underline" href={source.url} target="_blank" rel="noreferrer">{label} <ExternalLink size={13} className="inline"/></a> : <span>{label}{source.filename ? ` · ${source.filename}` : ''}</span>}
                            </div>;
                        })}
                    </div>}
                </>}
            </article>
        </div>
    );
}
