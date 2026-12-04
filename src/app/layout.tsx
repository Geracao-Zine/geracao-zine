import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import BarraInferior from "@/components/BarraInferior";
import { ProvedorDeSessao } from "@/components/ProvedorDeSessao";
import { ProvedorDeAvisos } from "@/components/Aviso";
import { ProvedorDeConfirmacao } from "@/components/Confirmar";
import { ProvedorDeDicas } from "@/components/Dica";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Geração Zine",
	description: "Geracao-Zine é uma organização open-source dedicada ao desenvolvimento de ferramentas digitais para criação de zines na web.",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="pt-br">
			<body
				className={`${geistSans.variable} ${geistMono.variable} antialiased`}
			>
				<main className="w-full flex flex-col">
					<ProvedorDeSessao>
						<ProvedorDeAvisos>
							<ProvedorDeConfirmacao>
								<ProvedorDeDicas>
									<Navbar />
									<BarraInferior />
									{/* pb extra no celular: a barra inferior e fixa e cobriria o fim da
									    pagina. Reservar aqui evita que cada pagina lembre disso. */}
									<div className="pt-[var(--navbar-height)] pb-[var(--barra-inferior)]">
										{children}
									</div>
								</ProvedorDeDicas>
							</ProvedorDeConfirmacao>
						</ProvedorDeAvisos>
					</ProvedorDeSessao>
				</main>
			</body>
		</html>
	);
}
