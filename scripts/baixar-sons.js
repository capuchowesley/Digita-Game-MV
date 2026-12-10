// Baixa os sons originais (tonejs-instruments, CC-BY 3.0), converte para MONO MP3 leve e grava em
// engines/<jogo>/sons/<som>/ + index.json (lista de notas, ex.: ["As1","C3"]) + LICENCA.txt, como o jogo espera.
// Uso (Node 18+, git e ffmpeg):   node scripts/baixar-sons.js
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
// pasta do jogo em engines/  ->  sons do tonejs-instruments que ele usa
const PROJETOS = { trompete: ['trumpet'] };
const BITRATE = '64k';
const sons = [...new Set(Object.values(PROJETOS).flat())];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tonejs-instruments-'));
console.log('Baixando amostras do GitHub:', sons.join(', '));
const git = (a, cwd) => execFileSync('git', a, { cwd, stdio: 'inherit' });
git(['clone', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/nbrosowsky/tonejs-instruments.git', tmp]);
git(['sparse-checkout', 'set', ...sons.map(i => 'samples/' + i)], tmp);
const src = path.join(tmp, 'samples');
const NOTE = /^([A-G])(s?)(\d)\.(mp3|wav|ogg)$/i;
for (const [eng, nomes] of Object.entries(PROJETOS)) {
  const out = path.join(__dirname, '..', 'engines', eng, 'sons');
  for (const inst of nomes) {
    const dir = path.join(src, inst), dst = path.join(out, inst);
    if (!fs.existsSync(dir)) { console.warn('Pasta não encontrada, pulando:', dir); continue; }
    fs.rmSync(dst, { recursive: true, force: true }); fs.mkdirSync(dst, { recursive: true });
    const lista = [];
    for (const f of fs.readdirSync(dir).sort()) {
      const m = f.match(NOTE); if (!m) continue;
      const nome = m[1].toUpperCase() + m[2].toLowerCase() + m[3];
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, f), '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', BITRATE, path.join(dst, nome + '.mp3')]);
      lista.push(nome);
    }
    if (!lista.length) throw new Error('Nenhuma amostra em ' + dir);
    fs.writeFileSync(path.join(dst, 'index.json'), JSON.stringify(lista) + '\n');
    console.log(eng + '/' + inst + ':', lista.length, 'notas');
  }
  fs.writeFileSync(path.join(out, 'LICENCA.txt'), 'Gravações: projeto tonejs-instruments (Nicholas Brosowsky), licença CC-BY 3.0: https://github.com/nbrosowsky/tonejs-instruments\nConvertidas para mono/MP3 (' + BITRATE + ').\n');
}
