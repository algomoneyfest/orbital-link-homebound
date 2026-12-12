import { localeFor, localizedText } from './localization.js';

// Public receiving addresses supplied by Algomoneyfest. Keep case and spelling intact.
export const DONATION_WALLETS = Object.freeze([
  { id: 'btc', label: 'Bitcoin (BTC) · Bitcoin', address: 'bc1q982kzdhqpnx4d6g7hraxznelr5vasztg4crprg' },
  { id: 'usdt-tron', label: 'Tether USD (USDT) · TRON (TRC-20)', address: 'TCTHUuN89nB9FEssRVuY4V9ubSm2ZPj4GQ' },
  { id: 'usdt-ethereum', label: 'Tether USD (USDT) · Ethereum (ERC-20)', address: '0x4587Cc04567C718Fa8174FAD0c8b9d36a2f1B81E' },
  { id: 'usdt-polygon', label: 'Tether USD (USDT) · Polygon', address: '0x4587Cc04567C718Fa8174FAD0c8b9d36a2f1B81E' },
  { id: 'sol', label: 'Solana (SOL) · Solana', address: '3Rcpk6Z5qL7zERjamUNLx6f1bwBy1RZRXZs1h1UVpJCd' },
]);
export const AMFT_TOKEN = Object.freeze({ id: 'amft', address: 'HoBAEJhs7xqk6qAo9v2ea4Y34Ff5vyTKEfpMqWKGpump' });

const copy = {
  title: localizedText('Algomoneyfest · Donations', 'Algomoneyfest · Donaciones', 'Algomoneyfest · Doações', 'Algomoneyfest · Dons', 'Algomoneyfest · Spenden', 'Algomoneyfest · Donazioni'),
  intro: localizedText('Optional support for the studio. Donations do not unlock rewards or change your game.', 'Apoyo voluntario al estudio. Las donaciones no desbloquean recompensas ni cambian tu partida.', 'Apoio voluntário ao estúdio. As doações não desbloqueiam recompensas nem alteram sua partida.', 'Soutien facultatif au studio. Les dons ne débloquent aucune récompense et ne modifient pas votre partie.', 'Freiwillige Unterstützung für das Studio. Spenden schalten keine Belohnungen frei und verändern dein Spiel nicht.', 'Sostegno facoltativo allo studio. Le donazioni non sbloccano ricompense e non modificano la partita.'),
  network: localizedText('Use the asset and network shown for each address.', 'Usa el activo y la red indicados para cada dirección.', 'Use o ativo e a rede indicados para cada endereço.', 'Utilisez l’actif et le réseau indiqués pour chaque adresse.', 'Verwende für jede Adresse die angegebene Kryptowährung und das angegebene Netzwerk.', 'Usa la valuta e la rete indicate per ogni indirizzo.'),
  copy: localizedText('Copy address', 'Copiar dirección', 'Copiar endereço', 'Copier l’adresse', 'Adresse kopieren', 'Copia indirizzo'),
  copied: localizedText('Address copied', 'Dirección copiada', 'Endereço copiado', 'Adresse copiée', 'Adresse kopiert', 'Indirizzo copiato'),
  manual: localizedText('Automatic copy is unavailable. Select the address and copy it manually.', 'La copia automática no está disponible. Selecciona la dirección y cópiala manualmente.', 'A cópia automática não está disponível. Selecione o endereço e copie manualmente.', 'La copie automatique est indisponible. Sélectionnez l’adresse et copiez-la manuellement.', 'Automatisches Kopieren ist nicht verfügbar. Markiere die Adresse und kopiere sie manuell.', 'La copia automatica non è disponibile. Seleziona l’indirizzo e copialo manualmente.'),
  amft: localizedText('Support and burn Algomoneyfest Coin $AMFT · Solana', 'Apoya y quema Algomoneyfest Coin $AMFT · Solana', 'Apoie e queime Algomoneyfest Coin $AMFT · Solana', 'Soutenez et brûlez Algomoneyfest Coin $AMFT · Solana', 'Unterstütze und verbrenne Algomoneyfest Coin $AMFT · Solana', 'Sostieni e brucia Algomoneyfest Coin $AMFT · Solana'),
  mint: localizedText('Token address (mint)', 'Dirección del token (mint)', 'Endereço do token (mint)', 'Adresse du token (mint)', 'Token-Adresse (Mint)', 'Indirizzo del token (mint)'),
  mintHelp: localizedText('This identifies the token; it is not a donation wallet. Any token burn must be performed separately in a compatible wallet.', 'Esta dirección identifica el token; no es una billetera de donación. La quema se realiza por separado desde una billetera compatible.', 'Este endereço identifica o token; não é uma carteira de doação. A queima é feita separadamente em uma carteira compatível.', 'Cette adresse identifie le token ; ce n’est pas un portefeuille de don. La destruction de tokens s’effectue séparément dans un portefeuille compatible.', 'Diese Adresse identifiziert den Token und ist keine Spenden-Wallet. Das Verbrennen erfolgt separat in einer kompatiblen Wallet.', 'Questo indirizzo identifica il token; non è un portafoglio per donazioni. Il burn si esegue separatamente con un portafoglio compatibile.'),
};
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const text = (key, locale) => copy[key][localeFor(locale)];

export function donationsMarkup(locale) {
  const button = (id, label) => `<button type="button" class="small donation-copy" data-donation-copy="${id}" aria-label="${escape(text('copy', locale) + ' · ' + label)}">${escape(text('copy', locale))}</button>`;
  return `<section class="studio-donations" aria-labelledby="donations-title"><h3 id="donations-title">${escape(text('title', locale))}</h3><p class="donation-intro">${escape(text('intro', locale))}</p><p class="donation-network">${escape(text('network', locale))}</p><ul class="donation-list">${DONATION_WALLETS.map(wallet => `<li class="donation-card"><div class="donation-heading"><h4>${escape(wallet.label)}</h4>${button(wallet.id, wallet.label)}</div><code class="donation-address" data-donation-address="${wallet.id}">${escape(wallet.address)}</code></li>`).join('')}</ul><article class="donation-card amft-support"><h4>${escape(text('amft', locale))}</h4><p class="donation-mint-label">${escape(text('mint', locale))}</p><code class="donation-address" data-donation-address="amft">${AMFT_TOKEN.address}</code>${button('amft', '$AMFT · ' + text('mint', locale))}<p class="donation-mint-help">${escape(text('mintHelp', locale))}</p></article><p class="donation-copy-status" role="status" aria-live="polite" aria-atomic="true"></p></section>`;
}

export function attachDonationCopy(container, locale, clipboard = navigator.clipboard) {
  const destinations = [...DONATION_WALLETS, AMFT_TOKEN];
  const status = container.querySelector('.donation-copy-status');
  for (const button of container.querySelectorAll('[data-donation-copy]')) {
    button.addEventListener('click', async () => {
      const destination = destinations.find(wallet => wallet.id === button.dataset.donationCopy);
      if (!destination) return;
      button.disabled = true;
      try {
        if (!clipboard?.writeText) throw Error('Clipboard unavailable');
        await clipboard.writeText(destination.address);
        if (container.isConnected) {
          status.textContent = `${text('copied', locale)} · ${destination.label || '$AMFT'}`;
          button.textContent = text('copied', locale);
        }
      } catch {
        if (container.isConnected) {
          status.textContent = text('manual', locale);
          const address = container.querySelector(`[data-donation-address="${destination.id}"]`);
          const range = container.ownerDocument.createRange();
          range.selectNodeContents(address);
          const selection = container.ownerDocument.getSelection();
          selection?.removeAllRanges(); selection?.addRange(range);
        }
      } finally { button.disabled = false; }
    });
  }
}
