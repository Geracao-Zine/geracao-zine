import { redirect } from "next/navigation";

type Props = {
        searchParams: Promise<{ aba?: string | string[] }>;
};

/** A biblioteca vive na home; links antigos de /Library continuam funcionando. */
export default async function LibraryPage({ searchParams }: Props): Promise<never> {
        const params = await searchParams;
        const aba = Array.isArray(params.aba) ? params.aba[0] : params.aba;

        redirect(aba ? `/?aba=${encodeURIComponent(aba)}#biblioteca` : "/#biblioteca");
}
