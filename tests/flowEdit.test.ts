import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contextFor, mergePlan, validatePlan, type Plan } from '../src/lib/flowEdit.ts';
import type { ClientBoard } from '../src/types.ts';

const board: ClientBoard = {
  id: 'client',
  clientName: 'Teste',
  objective: '',
  segment: '',
  monthlyBudget: '',
  updatedAt: '',
  nodes: [
    {
      id: 'a',
      title: 'Início',
      type: 'stage',
      x: 50,
      y: 60,
      width: 300,
      owner: 'A',
      imageUrl: 'private',
    },
    { id: 'b', title: 'Fim', type: 'stage', x: 400, y: 60, width: 300 },
  ],
  edges: [{ id: 'e', from: 'a', to: 'b', fromSide: 'right', toSide: 'left' }],
};
const edit: Plan = {
  summary: '',
  nodes: [],
  edges: [],
  changes: [{ id: 'a', field: 'owner', value: 'B' }],
};

test('Edição preserva ids, posições, imagens e conexões sem alterar o original', () => {
  const next = mergePlan(board, validatePlan(board, [], 'update', edit, 120));
  assert.deepEqual(next.nodes[0], { ...board.nodes[0], owner: 'B' });
  assert.equal(board.nodes[0].owner, 'A');
  assert.deepEqual(next.edges, board.edges);
  assert.deepEqual(next.nodes[1], board.nodes[1]);
});

test('Seleção restringe contexto e alterações', () => {
  const ctx = contextFor(board, ['b'], 'update');
  assert.deepEqual(
    ctx.nodes.map((n) => n.id),
    ['b'],
  );
  assert.equal(ctx.edges.length, 0);
  assert.ok(!JSON.stringify(contextFor(board, [], 'append')).includes('private'));
  assert.throws(() => validatePlan(board, ['b'], 'update', edit, 120));
  assert.throws(() => validatePlan(board, [], 'append', edit, 120));
  assert.throws(() =>
    validatePlan(
      board,
      [],
      'update',
      { ...edit, changes: [{ ...edit.changes[0], field: 'id' as never }] },
      120,
    ),
  );
});

test('Novos blocos podem se ligar aos atuais, sem duplicar ligações', () => {
  const plan: Plan = {
    summary: '',
    changes: [],
    nodes: [{ ...board.nodes[1], id: 'c' }],
    edges: [...board.edges, { ...board.edges[0], id: 'e2', to: 'c' }],
  };
  const result = mergePlan(board, validatePlan(board, [], 'append', plan, 3));
  assert.equal(result.nodes.length, 3);
  assert.equal(result.edges.length, 2);
  assert.throws(() => validatePlan(board, [], 'append', plan, 2));
  assert.throws(() => validatePlan(board, [], 'replace', plan, 3));
  assert.throws(() => validatePlan(board, [], 'append', { ...plan, nodes: [] }, 3));
  assert.deepEqual(mergePlan(board, { ...plan, edges: [] }, false).nodes, plan.nodes);
});
