import type { JSX } from "react";

type Props = {
        html: string;
        className?: string;
};

export default function DocumentoLegal({ html, className = "" }: Props): JSX.Element {
        return (
                <article
                        className={`documento-legal ${className}`}
                        dangerouslySetInnerHTML={{ __html: html }}
                />
        );
}
