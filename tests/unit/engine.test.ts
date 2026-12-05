import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFS, customBrief } from '../../src/sim/briefs';
import { clock, DEFAULT_CONFIG, metrics, Simulation, type Phase } from '../../src/sim/engine';

const finish = (sim: Simulation): Simulation => {
  sim.run(60 * 8 * 30);
  return sim;
};

describe('workflow engine', () => {
  for (const brief of [...BRIEFS, customBrief('Invoices')]) {
    test(`${brief.id}: every story ships and the release completes`, () => {
      const sim = finish(Simulation.start(brief));
      assert.equal(sim.done, true);
      assert.equal(sim.state.tasks.length, brief.tasks.length);
      assert.ok(sim.state.tasks.every((t) => t.column === 'done' && t.doneAt !== null));
      assert.equal(sim.state.pipeline?.step, 5);
      const keys = sim.state.messages.map((m) => m.key);
      for (const k of [
        'msg.kickoff',
        'msg.story',
        'msg.design',
        'msg.picked',
        'msg.prOpen',
        'msg.approved',
        'msg.passed',
        'msg.pipe.prod',
        'msg.done',
      ])
        assert.ok(keys.includes(k), `missing ${k}`);
    });
  }

  test('phases happen in order', () => {
    const sim = Simulation.start(BRIEFS[0]!);
    const seen: Phase[] = [];
    while (!sim.done && sim.state.now < 20000) {
      sim.step();
      if (seen.at(-1) !== sim.state.phase) seen.push(sim.state.phase);
    }
    assert.deepEqual(seen, ['kickoff', 'planning', 'design', 'build', 'release', 'retro', 'done']);
  });

  test('deterministic for a seed, different across seeds', () => {
    const a = finish(Simulation.start(BRIEFS[1]!)).state;
    const b = finish(Simulation.start(BRIEFS[1]!)).state;
    const c = finish(Simulation.start(BRIEFS[1]!, { ...DEFAULT_CONFIG, seed: 99 })).state;
    assert.deepEqual(a.messages, b.messages);
    assert.notDeepEqual(
      a.messages.map((m) => m.t),
      c.messages.map((m) => m.t),
    );
  });

  test('more developers finish sooner; zero bug rate means zero bugs', () => {
    const one = metrics(finish(Simulation.start(BRIEFS[1]!, { ...DEFAULT_CONFIG, devs: 1 })).state);
    const three = metrics(finish(Simulation.start(BRIEFS[1]!, { ...DEFAULT_CONFIG, devs: 3 })).state);
    assert.ok(three.minutes < one.minutes, `${three.minutes} < ${one.minutes}`);
    const clean = metrics(finish(Simulation.start(BRIEFS[0]!, { ...DEFAULT_CONFIG, bugRate: 0, changeRate: 0 })).state);
    assert.equal(clean.bugs + clean.changes, 0);
  });

  test('peer review with one developer falls back to the architect (no deadlock)', () => {
    const sim = finish(Simulation.start(BRIEFS[2]!, { ...DEFAULT_CONFIG, devs: 1, review: 'peer' }));
    assert.equal(sim.reviewMode(), 'architect');
    assert.equal(sim.done, true);
  });

  test('manual assignment routes a task to the chosen developer', () => {
    const sim = Simulation.start(BRIEFS[0]!, { ...DEFAULT_CONFIG, devs: 3 });
    while (sim.state.phase !== 'build') sim.step();
    const last = sim.state.tasks.at(-1)!;
    assert.equal(sim.assign(last.id, 'dev3'), true);
    assert.equal(sim.assign(last.id, 'tester'), false);
    finish(sim);
    const picked = sim.state.messages.find((m) => m.key === 'msg.picked' && m.taskId === last.id);
    assert.equal(picked?.from, 'dev3');
  });

  test('snapshots allow replay at any minute', () => {
    const sim = finish(Simulation.start(BRIEFS[0]!));
    const mid = sim.stateAt(Math.floor(sim.state.now / 2));
    assert.ok(mid.now <= sim.state.now / 2 && mid.now > sim.state.now / 2 - 6);
    assert.ok(mid.tasks.some((t) => t.column !== 'done'));
    assert.equal(sim.stateAt(0).now, 0);
  });

  test('clock uses 8-hour days from 09:00', () => {
    assert.deepEqual(clock(0), { day: 1, time: '09:00' });
    assert.deepEqual(clock(479), { day: 1, time: '16:59' });
    assert.deepEqual(clock(480 + 75), { day: 2, time: '10:15' });
  });
});
