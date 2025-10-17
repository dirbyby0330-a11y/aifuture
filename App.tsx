import React, { useState, useRef } from 'react';
import { Block, BlockType } from './types';
import html2canvas from 'html2canvas';

const sourceBlocks: { type: BlockType; content: string; description: string }[] = [
  { type: '<table>', content: '', description: '표 시작' },
  { type: '</table>', content: '', description: '표 끝' },
  { type: '<tr>', content: '', description: '행 시작' },
  { type: '</tr>', content: '', description: '행 끝' },
  { type: '<th>', content: '', description: '머리글 시작' },
  { type: '</th>', content: '', description: '머리글 끝' },
  { type: '<td>', content: '', description: '데이터 시작' },
  { type: '</td>', content: '', description: '데이터 끝' },
  { type: 'text', content: '텍스트', description: '텍스트' },
];

const blockInfo: { [key in BlockType]: { color: string; description: string } } = {
  '<table>': { color: 'bg-sky-200', description: "table은 '표'를 의미하며, 표를 시작하는 태그" },
  '</table>': { color: 'bg-sky-200', description: '표를 마무리하는 태그' },
  '<tr>': { color: 'bg-green-200', description: "table row 즉, '표의 행'을 의미하며, 한 행을 시작하는 태그" },
  '</tr>': { color: 'bg-green-200', description: '한 행을 마무리하는 태그' },
  '<th>': { color: 'bg-amber-200', description: "table header 즉, '표의 머리글'을 의미하며, 표의 머리글 임을 알리는 태그" },
  '</th>': { color: 'bg-amber-200', description: '표의 머리글을 마무리하는 태그' },
  '<td>': { color: 'bg-rose-200', description: "table data 즉, '표의 데이터'를 의미하며, 표에 담을 데이터 임을 알리는 태그" },
  '</td>': { color: 'bg-rose-200', description: '표에 담을 데이터를 마무리하는 태그' },
  'text': { color: 'bg-gray-200', description: '' },
};

const App: React.FC = () => {
    const [history, setHistory] = useState<Block[][]>([[]]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const blocks = history[historyIndex];

    const [draggedItem, setDraggedItem] = useState<Block | { type: BlockType; content: string } | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const [copyButtonText, setCopyButtonText] = useState('코드 복사');
    const [isExampleOpen, setIsExampleOpen] = useState(false);

    const updateStateAndHistory = (newBlocks: Block[]) => {
        const newHistory = history.slice(0, historyIndex + 1);
        setHistory([...newHistory, newBlocks]);
        setHistoryIndex(newHistory.length);
    };

    const handleUndo = () => {
        if (historyIndex > 0) {
            setHistoryIndex(historyIndex - 1);
        }
    };

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            setHistoryIndex(historyIndex + 1);
        }
    };
    
    const handleDragStart = (item: Block | { type: BlockType; content: string }) => {
        setDraggedItem(item);
    };

    const handleDragEnd = () => {
        setDraggedItem(null);
        setDragOverIndex(null);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedItem) {
            setDragOverIndex(index);
        }
    };

    const handleDrop = (index: number) => {
        if (!draggedItem) return;

        let newBlocks = [...blocks];
        if ('id' in draggedItem) { // Moving existing block
            const draggedBlock = draggedItem as Block;
            const fromIndex = newBlocks.findIndex(b => b.id === draggedBlock.id);
            if(fromIndex > -1) {
                newBlocks.splice(fromIndex, 1);
                newBlocks.splice(index, 0, draggedBlock);
            }
        } else { // Adding new block
            const newBlock: Block = {
                id: Date.now(),
                type: draggedItem.type,
                content: draggedItem.content
            };
            newBlocks.splice(index, 0, newBlock);
        }
        updateStateAndHistory(newBlocks);
        setDraggedItem(null);
        setDragOverIndex(null);
    };
    
     const handleCanvasDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        // When dragging over the canvas but not over a specific block,
        // set the drop indicator to the end of the list.
        if (e.target === e.currentTarget) {
            setDragOverIndex(blocks.length);
        }
    };

    const handleCanvasDrop = (e: React.DragEvent) => {
        e.preventDefault();
        // Only handle drops on the canvas background, not on child elements (blocks).
        if (e.target === e.currentTarget && draggedItem) {
             handleDrop(blocks.length);
        }
        handleDragEnd();
    };

    const handleDelete = (id: number) => {
        updateStateAndHistory(blocks.filter(block => block.id !== id));
    };

    const handleContentChange = (id: number, content: string) => {
        const newBlocks = blocks.map(block =>
            block.id === id ? { ...block, content } : block
        );
        // Do not push to history on every keystroke
        const currentHistory = [...history];
        currentHistory[historyIndex] = newBlocks;
        setHistory(currentHistory);
    };
    
    const handleFocus = (id: number, content: string) => {
      if (content === '텍스트') {
        handleContentChange(id, '');
      }
    };

    const handleSourceBlockClick = (sourceBlock: { type: BlockType; content: string }) => {
        const newBlock: Block = {
            id: Date.now(),
            type: sourceBlock.type,
            content: sourceBlock.content,
        };
        const newBlocks = [...blocks, newBlock];
        updateStateAndHistory(newBlocks);
    };

    const generateHtml = () => {
        let html = '';
        let indentLevel = 0;
        const indentSize = 2;

        blocks.forEach(block => {
            const isClosingTag = block.type.startsWith('</');
            const isSelfContained = ['text'].includes(block.type);

            if (isClosingTag) {
                indentLevel = Math.max(0, indentLevel - 1);
            }

            const indent = ' '.repeat(indentLevel * indentSize);
            
            if (block.type === 'text') {
                html += `${indent}${block.content.replace(/\n/g, `<br>${indent}`)}\n`;
            } else {
                 html += `${indent}${block.type}\n`;
            }

            if (!isClosingTag && !isSelfContained) {
                indentLevel++;
            }
        });
        return html;
    };
    
    const downloadCanvasAsJpg = () => {
        if (canvasRef.current) {
            html2canvas(canvasRef.current).then((canvas) => {
                const link = document.createElement('a');
                link.download = 'coding-canvas.jpg';
                link.href = canvas.toDataURL('image/jpeg');
                link.click();
            });
        }
    };

    const handleCopyCode = () => {
        const codeToCopy = generateHtml();
        navigator.clipboard.writeText(codeToCopy).then(() => {
            setCopyButtonText('복사 완료!');
            setTimeout(() => setCopyButtonText('코드 복사'), 2000);
        }, (err) => {
            console.error('Could not copy text: ', err);
            alert('코드 복사에 실패했습니다.');
        });
    };

    const exampleCode = `<table>
  <tr>
    <th>이름</th>
    <th>국어</th>
    <th>수학</th>
    <th>영어</th>
  </tr>
  <tr>
    <td>김OO</td>
    <td>95</td>
    <td>88</td>
    <td>90</td>
  </tr>
  <tr>
    <td>이XX</td>
    <td>89</td>
    <td>92</td>
    <td>94</td>
  </tr>
</table>`;

    return (
        <div className="flex flex-col h-screen p-4 bg-gray-100">
            {/* Example Section */}
            <div className="mb-4 bg-white rounded-lg border border-gray-200 shadow-sm flex-shrink-0">
                 <button
                    onClick={() => setIsExampleOpen(!isExampleOpen)}
                    className="w-full p-4 flex justify-between items-center text-left"
                    aria-expanded={isExampleOpen}
                    aria-controls="example-content"
                >
                    <h2 className="text-xl font-bold text-gray-800">✨ HTML 테이블 만들기 예시</h2>
                    <span className="flex items-center text-sm text-gray-500 hover:text-gray-800">
                        {isExampleOpen ? '숨기기' : '자세히 보기'}
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ml-2 transform transition-transform duration-300 ${isExampleOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </span>
                </button>
                <div
                    id="example-content"
                    className={`transition-all duration-500 ease-in-out overflow-hidden ${isExampleOpen ? 'max-h-[1000px]' : 'max-h-0'}`}
                >
                    <div className="px-4 pb-4 pt-0">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Example Preview */}
                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-gray-700">테이블 예시)</h3>
                                <div className="preview-container border border-gray-300 rounded-md p-4 bg-white h-full">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>이름</th>
                                                <th>국어</th>
                                                <th>수학</th>
                                                <th>영어</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td>김OO</td>
                                                <td>95</td>
                                                <td>88</td>
                                                <td>90</td>
                                            </tr>
                                            <tr>
                                                <td>이XX</td>
                                                <td>89</td>
                                                <td>92</td>
                                                <td>94</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            {/* Example Code */}
                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-gray-700">html 코드</h3>
                                <pre className="bg-gray-800 text-white p-4 rounded-md overflow-x-auto h-full text-sm">
                                    <code>{exampleCode}</code>
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main App Grid */}
            <div className="app-grid flex-grow min-h-0">
                {/* Source Panel */}
                <div className="panel">
                    <h2 className="text-lg font-bold mb-4">HTML 블록</h2>
                    {sourceBlocks.map((block, index) => (
                        <div
                            key={index}
                            className={`block block-source ${blockInfo[block.type].color} flex-col items-start`}
                            draggable
                            onDragStart={() => handleDragStart({ type: block.type, content: block.content })}
                            onDragEnd={handleDragEnd}
                            onClick={() => handleSourceBlockClick(block)}
                        >
                            <div className="font-mono font-bold">{block.type}</div>
                            <div className="text-sm text-gray-700">{block.description}</div>
                        </div>
                    ))}
                </div>

                {/* Canvas Panel */}
                <div className="panel">
                    <div className="flex justify-between items-center mb-4 flex-shrink-0">
                        <h2 className="text-lg font-bold">코딩 캔버스</h2>
                        <div>
                            <button onClick={downloadCanvasAsJpg} className="px-3 py-1 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm mr-2">다운하기</button>
                            <button onClick={handleUndo} disabled={historyIndex === 0} className="px-2 py-1 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed">↩️</button>
                            <button onClick={handleRedo} disabled={historyIndex === history.length - 1} className="px-2 py-1 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed ml-2">↪️</button>
                        </div>
                    </div>

                    <div 
                        ref={canvasRef} 
                        className="p-2 bg-white border border-gray-300 rounded-md flex-grow"
                        onDragOver={handleCanvasDragOver}
                        onDrop={handleCanvasDrop}
                    >
                        {blocks.map((block, index) => (
                            <React.Fragment key={block.id}>
                                {dragOverIndex === index && <div className="drop-indicator"></div>}
                                <div
                                    className={`block block-canvas ${blockInfo[block.type].color} ${draggedItem && 'id' in draggedItem && draggedItem.id === block.id ? 'dragging' : ''}`}
                                    draggable
                                    onDragStart={() => handleDragStart(block)}
                                    onDragEnd={handleDragEnd}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDrop={(e) => { e.stopPropagation(); handleDrop(index); }}
                                >
                                    <div className="flex-grow flex items-center">
                                        <span className="font-mono font-bold mr-4">{block.type}</span>
                                        {block.type === 'text' ? (
                                            <textarea
                                                value={block.content}
                                                onFocus={(e) => handleFocus(block.id, e.target.value)}
                                                onChange={(e) => handleContentChange(block.id, e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                                className="bg-transparent border border-gray-300 rounded px-2 py-1 w-full focus:outline-none focus:ring-1 focus:ring-blue-500 flex-grow"
                                                rows={1}
                                                style={{ resize: 'none', overflow: 'hidden' }}
                                                onInput={(e) => {
                                                    const target = e.target as HTMLTextAreaElement;
                                                    target.style.height = 'auto';
                                                    target.style.height = `${target.scrollHeight}px`;
                                                }}
                                            />
                                        ) : (
                                            <span className="text-gray-500 text-sm flex-grow">{blockInfo[block.type].description}</span>
                                        )}
                                        <button
                                            onClick={(e) => {e.stopPropagation(); handleDelete(block.id);}}
                                            className="action-btn ml-2"
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                                          </svg>
                                        </button>
                                    </div>
                                </div>
                            </React.Fragment>
                        ))}
                         {dragOverIndex === blocks.length && <div className="drop-indicator"></div>}
                    </div>
                </div>

                {/* Preview Panel */}
                <div className="panel">
                     <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold">HTML 코드</h2>
                        <button onClick={handleCopyCode} className="px-3 py-1 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm">
                            {copyButtonText}
                        </button>
                    </div>
                    <pre className="bg-gray-800 text-white p-4 rounded-md overflow-x-auto">
                        <code>{generateHtml()}</code>
                    </pre>
                    <h2 className="text-lg font-bold my-4">미리보기</h2>
                    <div 
                        className="border border-gray-300 rounded-md p-4 bg-white preview-container flex-grow"
                        dangerouslySetInnerHTML={{ __html: generateHtml() }} 
                    />
                </div>
            </div>
        </div>
    );
};

export default App;