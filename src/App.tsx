import { useState, useEffect, useRef } from "react";
import './App.css'

interface TranslationHistory {
  id: string;
  timestamp: number;
  original: string;
  translated: string;
}

interface ManualEdit {
  startLine: number;
  endLine: number;
  originalText: string;
  editedText: string;
}

export default function App() {
  const [text, setText] = useState("");
  const [translated, setTranslated] = useState("");
  const [loading, setLoading] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1);
  const [isLocked, setIsLocked] = useState(false);
  const [history, setHistory] = useState<TranslationHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [manualEdits, setManualEdits] = useState<ManualEdit[]>([]);
  const [lastTranslated, setLastTranslated] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  
  const textareaRef1 = useRef<HTMLTextAreaElement>(null);
  const textareaRef2 = useRef<HTMLTextAreaElement>(null);

  // Carrega do localStorage ao montar
  useEffect(() => {
    const savedText = localStorage.getItem("originalText");
    const savedTranslated = localStorage.getItem("translatedText");
    const savedLastTranslated = localStorage.getItem("lastTranslated");
    const savedLocked = localStorage.getItem("isLocked");
    const savedHistory = localStorage.getItem("translationHistory");
    const savedEdits = localStorage.getItem("manualEdits");
    
    console.log("🔍 Carregando do localStorage:");
    console.log("  - History:", savedHistory ? JSON.parse(savedHistory).length + " items" : "vazio");
    console.log("  - ManualEdits:", savedEdits ? JSON.parse(savedEdits).length + " edições" : "vazio");
    console.log("  - LastTranslated:", savedLastTranslated ? "OK" : "vazio");
    
    if (savedText) setText(savedText);
    if (savedTranslated) setTranslated(savedTranslated);
    if (savedLastTranslated) setLastTranslated(savedLastTranslated);
    if (savedLocked) setIsLocked(savedLocked === "true");
    if (savedHistory) {
      const parsed = JSON.parse(savedHistory);
      console.log("✅ Histórico carregado:", parsed);
      setHistory(parsed);
    }
    if (savedEdits) {
      const parsed = JSON.parse(savedEdits);
      console.log("✅ Edições carregadas:", parsed);
      setManualEdits(parsed);
    }
    
    setIsLoaded(true); // Marca como carregado
  }, []);

  // Salva no localStorage quando mudar
  useEffect(() => {
    if (isLoaded && text) localStorage.setItem("originalText", text);
  }, [text, isLoaded]);

  useEffect(() => {
    if (isLoaded && translated) localStorage.setItem("translatedText", translated);
  }, [translated, isLoaded]);

  useEffect(() => {
    if (isLoaded && lastTranslated) localStorage.setItem("lastTranslated", lastTranslated);
  }, [lastTranslated, isLoaded]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem("isLocked", isLocked.toString());
  }, [isLocked, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      console.log("💾 Salvando translationHistory:", history.length, "items");
      localStorage.setItem("translationHistory", JSON.stringify(history));
    }
  }, [history, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      console.log("💾 Salvando manualEdits:", manualEdits);
      localStorage.setItem("manualEdits", JSON.stringify(manualEdits));
    }
  }, [manualEdits, isLoaded]);

  // Auto scroll
  useEffect(() => {
    
    if (!isScrolling) return;


    const interval = setInterval(() => {
      if (textareaRef1.current) {
        textareaRef1.current.scrollTop += scrollSpeed;
      }
      if (textareaRef2.current) {
        textareaRef2.current.scrollTop += scrollSpeed;
      }
    }, 30);

    return () => {
      clearInterval(interval);
    };
  }, [isScrolling, scrollSpeed]);

  // Detecta edições manuais
  const handleTranslatedChange = (newValue: string) => {
    console.log("🖊️ Detectando edições...");
    console.log("  - lastTranslated existe?", !!lastTranslated);
    
    if (lastTranslated) {
      // Detecta quais linhas foram editadas comparando com a tradução original
      const originalLines = lastTranslated.split("\n");
      const newLines = newValue.split("\n");
      const newEdits: ManualEdit[] = [];

      newLines.forEach((line, idx) => {
        if (originalLines[idx] !== undefined && originalLines[idx] !== line) {
          // Linha foi editada
          newEdits.push({
            startLine: idx,
            endLine: idx,
            originalText: originalLines[idx],
            editedText: line
          });
        }
      });

      console.log("  - Edições detectadas:", newEdits.length);

      // Remove edições que voltaram ao original
      const editsToKeep = newEdits.filter(edit => 
        edit.originalText !== edit.editedText
      );

      console.log("  - Edições mantidas:", editsToKeep.length);
      console.log("  - Edições:", editsToKeep);

      setManualEdits(editsToKeep);
    }
    setTranslated(newValue);
  };

  // Restaura versão do histórico
  const restoreFromHistory = (item: TranslationHistory) => {
    setText(item.original);
    setTranslated(item.translated);
    setLastTranslated(item.translated);
    setManualEdits([]); // Limpa edições ao restaurar
    setShowHistory(false);
  };

  // Função para baixar arquivo com as letras
  const downloadLyrics = () => {
    const content = `Versão em Português:
${text}


================================================


Versão em Inglês:
${translated}`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'traducao-letra.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  const handleScroll1 = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (textareaRef2.current) {
      textareaRef2.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleScroll2 = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (textareaRef1.current) {
      textareaRef1.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  // Função pra checar se é um acorde musical
  const isChord = (line: string): boolean => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    
    // Se a linha tem apenas acordes separados por espaços
    const parts = trimmed.split(/\s+/);
    const chordPattern = /^[A-G](#|b)?(m|maj|sus|dim|aug|add)?[0-9]?$/;
    return parts.every(part => chordPattern.test(part));
  };

  // Extrai acordes e suas posições de uma linha
  const extractChords = (line: string): { chord: string; position: number }[] => {
    const chords: { chord: string; position: number }[] = [];
    const chordPattern = /[A-G](#|b)?(m|maj|sus|dim|aug|add)?[0-9]?/g;
    let match;
    
    while ((match = chordPattern.exec(line)) !== null) {
      chords.push({ chord: match[0], position: match.index });
    }
    
    return chords;
  };

  // Reposiciona acordes proporcionalmente ao novo comprimento da linha
  const repositionChords = (
    originalLine: string,
    translatedLine: string,
    chords: { chord: string; position: number }[]
  ): string => {
    if (chords.length === 0) return translatedLine;
    
    const originalLength = originalLine.length;
    const translatedLength = translatedLine.length;
    
    if (originalLength === 0) return translatedLine;
    
    // Calcula novas posições proporcionalmente
    const newPositions = chords.map(c => ({
      chord: c.chord,
      position: Math.round((c.position / originalLength) * translatedLength)
    }));
    
    // Constrói linha com acordes reposicionados
    let result = "";
    let lastPos = 0;
    
    newPositions.forEach((c) => {
      const pos = Math.min(c.position, translatedLength);
      result += " ".repeat(Math.max(0, pos - lastPos)) + c.chord;
      lastPos = pos + c.chord.length;
    });
    
    return result;
  };

  async function translate() {
    if (!text.trim()) return;

    setLoading(true);
    setTranslated("Traduzindo...");


    try {
      // Separa linhas que são acordes das que não são, MANTENDO LINHAS VAZIAS
      const lines = text.split("\n");
      const linesToTranslate: string[] = [];
      const lineMap: { 
        index: number; 
        isChord: boolean; 
        isEmpty: boolean; 
        original: string;
        chords?: { chord: string; position: number }[];
        previousLineIndex?: number;
      }[] = [];
      
      lines.forEach((line, idx) => {
        const trimmedLine = line.trim();
        
        if (trimmedLine === "") {
          // Linha vazia - não traduz
          lineMap.push({ index: idx, isChord: false, isEmpty: true, original: line });
        } else if (isChord(line)) {
          // Linha só de acordes - salva posições e associa com próxima linha de letra
          const chords = extractChords(line);
          lineMap.push({ 
            index: idx, 
            isChord: true, 
            isEmpty: false, 
            original: line,
            chords: chords
          });
        } else {
          // Texto normal - traduz
          lineMap.push({ index: idx, isChord: false, isEmpty: false, original: line });
          linesToTranslate.push(line);
        }
      });
      

      // Traduz apenas as linhas que não são acordes
      if (linesToTranslate.length === 0) {
        setTranslated(text); // Mantém original se tudo for acorde
      } else {
        const textToTranslate = linesToTranslate.join("\n");
        
        
        const response = await fetch(
          "/api/deepl/v2/translate",
          {
            method: "POST",
            headers: {
              "Authorization": `DeepL-Auth-Key ${import.meta.env.VITE_DEEPL_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              text: [textToTranslate],
              source_lang: "PT",
              target_lang: "EN-US"
            })
          }
        );

        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("Erro da API:", errorText);
          throw new Error(`API retornou erro: ${response.status}`);
        }

        const data: { translations?: { text: string }[] } = await response.json();
        
        
        if (data.translations && data.translations[0]) {
          const translatedLines = data.translations[0].text.split("\n");
          let translatedIdx = 0;
          
          // Reconstrói EXATAMENTE com a mesma estrutura
          const reconstructed = lineMap.map((item, idx) => {
            if (item.isEmpty) {
              // Mantém linha vazia exatamente como era
              return item.original;
            } else if (item.isChord) {
              // Linha de acordes - verifica se tem linha de letra logo abaixo
              const nextItem = lineMap[idx + 1];
              if (nextItem && !nextItem.isChord && !nextItem.isEmpty && item.chords) {
                // Tem linha de letra abaixo - reposiciona os acordes
                const originalLyricLine = nextItem.original;
                const translatedLyricLine = translatedLines[translatedIdx] || originalLyricLine;
                return repositionChords(originalLyricLine, translatedLyricLine, item.chords);
              }
              // Mantém acorde como estava se não tem letra abaixo
              return item.original;
            } else {
              // Verifica se há edição manual para esta linha
              const manualEdit = manualEdits.find(edit => edit.startLine === idx);
              if (manualEdit) {
                return manualEdit.editedText; // Preserva edição manual
              }
              return translatedLines[translatedIdx++] || item.original;
            }
          });
          
          const finalTranslation = reconstructed.join("\n");
          setTranslated(finalTranslation);
          setLastTranslated(finalTranslation);
          
          console.log("📝 Adicionando ao histórico...");
          
          // Adiciona ao histórico
          const historyItem: TranslationHistory = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            original: text,
            translated: finalTranslation
          };
          
          console.log("  - Item criado:", historyItem);
          
          setHistory(prev => {
            const newHistory = [historyItem, ...prev].slice(0, 10);
            console.log("  - Novo histórico terá", newHistory.length, "items");
            return newHistory;
          });
          
        } else {
          console.error("Resposta sem translations");
          setTranslated("Erro ao traduzir.");
        }
      }
    } catch (err) {
      console.error("Erro na tradução:", err);
      setTranslated("Falha na tradução.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
      <div className="max-w-5xl w-full space-y-6">

        <h1 className="text-3xl font-bold text-center">
          Precise Translator
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="relative">
            <textarea
              ref={textareaRef1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onScroll={handleScroll1}
              placeholder="Cole o texto aqui..."
              className="h-150 w-full p-6 bg-slate-800 rounded-xl resize-y text-base leading-relaxed font-mono"
              style={{ 
                whiteSpace: "pre-wrap",
                scrollbarWidth: "thin",
                scrollbarColor: "#475569 #1e293b"
              }}
            />
            <div className="absolute bottom-3 right-3 px-3 py-1 bg-slate-700/90 rounded-lg text-xs font-mono text-slate-300">
              {text.length.toLocaleString()} caracteres
            </div>
          </div>

          <div className="relative">
            <textarea
              ref={textareaRef2}
              value={translated}
              onChange={(e) => !isLocked && handleTranslatedChange(e.target.value)}
              onScroll={handleScroll2}
              readOnly={isLocked}
              placeholder={isLocked ? "Tradução... (bloqueado)" : "Tradução... (editável - edições em amarelo)"}
              className={`h-150 w-full p-6 bg-slate-800/60 rounded-xl resize-y text-base leading-relaxed font-mono ${isLocked ? 'cursor-not-allowed opacity-80' : 'cursor-text'}`}
              style={{ 
                whiteSpace: "pre-wrap",
                scrollbarWidth: "thin",
                scrollbarColor: "#475569 #1e293b"
              }}
            />
            <div className="absolute top-3 right-3 flex gap-2 items-center">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="px-3 py-1 bg-slate-700/90 hover:bg-slate-600/90 rounded-lg text-xs transition-colors"
                title="Ver histórico de traduções"
              >
                📜 Histórico {history.length > 0 && `(${history.length})`}
              </button>
              <button
                onClick={() => setIsLocked(!isLocked)}
                className="px-3 py-1 bg-slate-700/90 hover:bg-slate-600/90 rounded-lg text-xs transition-colors"
                title={isLocked ? "Desbloquear edição" : "Bloquear edição"}
              >
                {isLocked ? "🔒 Bloqueado" : "🔓 Desbloqueado"}
              </button>
            </div>
            <div className="absolute bottom-3 right-3 flex gap-2 items-center">
              {manualEdits.length > 0 && (
                <div className="px-3 py-1 bg-yellow-900/50 rounded-lg text-xs font-mono text-yellow-200">
                  {manualEdits.length} edição{manualEdits.length > 1 ? 'ões' : ''} manual{manualEdits.length > 1 ? 'is' : ''}
                </div>
              )}
              <div className="px-3 py-1 bg-slate-700/90 rounded-lg text-xs font-mono text-slate-300">
                {translated.length.toLocaleString()} caracteres
              </div>
            </div>
          </div>
        </div>

        {/* Histórico de traduções */}
        {showHistory && history.length > 0 && (
          <div className="bg-slate-800 rounded-xl p-4 max-h-60 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">Histórico de Traduções</h3>
              <button
                onClick={() => setHistory([])}
                className="text-xs text-red-400 hover:text-red-300"
              >
                Limpar tudo
              </button>
            </div>
            <div className="space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-700/50 rounded-lg p-3 hover:bg-slate-700 transition-colors cursor-pointer"
                  onClick={() => restoreFromHistory(item)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-400">
                      {new Date(item.timestamp).toLocaleString('pt-BR')}
                    </span>
                    <button
                      className="text-xs text-indigo-400 hover:text-indigo-300"
                      onClick={(e) => {
                        e.stopPropagation();
                        restoreFromHistory(item);
                      }}
                    >
                      Restaurar
                    </button>
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    {item.translated.substring(0, 100)}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsScrolling(!isScrolling)}
              className="px-6 py-3 bg-green-600 rounded-xl hover:bg-green-500 flex items-center gap-2 transition-colors"
            >
              <span className="text-lg">{isScrolling ? "⏸" : "▶"}</span>
              {isScrolling ? "Pausar" : "Auto-Scroll"}
            </button>

            <div className="flex items-center gap-3">
              <span className="text-sm">Velocidade:</span>
              <input
                type="range"
                min="0.1"
                max="10"
                step="0.1"
                value={scrollSpeed}
                onChange={(e) => setScrollSpeed(Number(e.target.value))}
                className="w-32"
              />
              <input
                type="number"
                min="0.1"
                max="10"
                step="0.1"
                value={scrollSpeed}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val >= 0.1 && val <= 10) setScrollSpeed(val);
                }}
                className="w-16 px-2 py-1 bg-slate-800 rounded text-sm font-mono text-center"
              />
              <span className="text-sm">x</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={downloadLyrics}
              disabled={!text || !translated}
              className="px-6 py-3 bg-purple-600 rounded-xl hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              title="Baixar letra em português e inglês"
            >
              💾 Salvar Letra
            </button>

            <button
              onClick={translate}
              disabled={loading}
              className="px-6 py-3 bg-indigo-600 rounded-xl hover:bg-indigo-500 disabled:opacity-50 transition-colors"
            >
              Traduzir
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
