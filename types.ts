export type BlockType =
  | '<table>'
  | '<tr>'
  | '<th>'
  | '<td>'
  | 'text'
  | '</th>'
  | '</td>'
  | '</tr>'
  | '</table>';

export interface Block {
  id: number;
  type: BlockType;
  content: string;
}
