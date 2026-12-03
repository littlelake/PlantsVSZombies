import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { VIEW_H, VIEW_W } from '../core/constants';
import { LEVELS } from '../data/levels';
import { SLOT_COUNT, saves } from '../save/saveManager';
import { panel, roundRect, text } from '../render/draw';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { confirmBox, pickJsonFile, promptText } from '../ui/dom';
import { drawMenuBg } from './menuBg';
import { MainMenuScene } from './mainMenuScene';

export class SaveSlotsScene implements Scene {
  private buttons: Button[] = [];
  private statusMsg = '';
  private statusT = 0;

  constructor(public game: Game) {}

  enter(): void {
    this.rebuild();
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private flash(msg: string): void {
    this.statusMsg = msg;
    this.statusT = 3;
  }

  private slotBoxY(i: number): number {
    return 145 + i * 162;
  }

  private rebuild(): void {
    const btns: Button[] = [
      new Button(40, 28, 150, 48, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'wood', 19),
    ];

    for (let i = 0; i < SLOT_COUNT; i++) {
      const y = this.slotBoxY(i);
      const d = saves.readSlot(i);
      const isCur = saves.current === i;
      const by = y + 48;

      if (!d) {
        btns.push(new Button(720, by, 190, 48, '新建存档', async () => {
          const name = await promptText(`新建存档位 ${i + 1}`, `玩家 ${i + 1}`, 12);
          if (name) {
            saves.create(i, name);
            this.flash(`已创建并切换到存档「${name}」`);
            this.rebuild();
          }
        }, 'green', 19));
        btns.push(new Button(930, by, 190, 48, '导入 JSON', async () => {
          const content = await pickJsonFile();
          if (!content) return;
          if (saves.importSlot(i, content)) {
            this.flash(`已导入到存档位 ${i + 1}`);
            this.rebuild();
          } else {
            await confirmBox('导入失败', '所选文件不是有效的植物大战僵尸存档文件。', '知道了', '');
          }
        }, 'wood', 19));
      } else {
        btns.push(new Button(610, by, 126, 48, isCur ? '当前使用' : '切换', () => {
          saves.select(i);
          this.flash(`已切换到存档「${d.name}」`);
          this.rebuild();
        }, isCur ? 'stone' : 'green', 18));
        if (isCur) btns[btns.length - 1].disabled = true;

        btns.push(new Button(748, by, 96, 48, '改名', async () => {
          const name = await promptText('修改存档名称', d.name, 12);
          if (name) {
            saves.rename(i, name);
            this.flash(`已改名为「${name}」`);
            this.rebuild();
          }
        }, 'wood', 18));

        btns.push(new Button(856, by, 96, 48, '导出', () => {
          if (saves.exportSlot(i)) this.flash(`已导出「${d.name}」的 JSON 存档`);
        }, 'wood', 18));

        btns.push(new Button(964, by, 96, 48, '导入', async () => {
          const ok = await confirmBox('覆盖存档？', `导入文件将覆盖存档位 ${i + 1}（${d.name}）的数据，是否继续？`);
          if (!ok) return;
          const content = await pickJsonFile();
          if (!content) return;
          if (saves.importSlot(i, content)) {
            this.flash(`已导入并覆盖存档位 ${i + 1}`);
            this.rebuild();
          } else {
            await confirmBox('导入失败', '所选文件不是有效的植物大战僵尸存档文件。', '知道了', '');
          }
        }, 'wood', 18));

        btns.push(new Button(1072, by, 96, 48, '删除', async () => {
          const ok = await confirmBox('删除存档？', `确定要永久删除「${d.name}」的存档吗？此操作无法撤销。`, '确认删除', '取消');
          if (!ok) return;
          saves.remove(i);
          this.flash(`已删除存档位 ${i + 1}`);
          this.rebuild();
        }, 'red', 18));
      }
    }

    this.buttons = btns;
  }

  update(dt: number): void {
    if (this.statusT > 0) this.statusT = Math.max(0, this.statusT - dt);
    const m = this.game.mouse;
    updateCursor(this.game, this.buttons.some((b) => b.hit(m.x, m.y)));
  }

  onPointerDown(p: PointerInfo): void {
    clickButtons(this.buttons, p);
  }

  onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') this.game.setScene(new MainMenuScene(this.game));
  }

  render(ctx: CanvasRenderingContext2D): void {
    drawMenuBg(ctx, this.game.time, false);
    text(ctx, '存档管理（3 个本地存档位）', VIEW_W / 2, 54, 38, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 7 });

    panel(ctx, 56, 108, VIEW_W - 112, 540, 20);

    for (let i = 0; i < SLOT_COUNT; i++) {
      const y = this.slotBoxY(i);
      const d = saves.readSlot(i);
      const isCur = saves.current === i;
      roundRect(ctx, 88, y, VIEW_W - 176, 142, 14);
      ctx.fillStyle = isCur ? 'rgba(130, 195, 70, 0.28)' : 'rgba(0, 0, 0, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isCur ? '#a8f060' : '#a8844c';
      ctx.stroke();

      text(ctx, `存档位 ${i + 1}`, 120, y + 34, 18, { color: '#d8bc88', align: 'left' });
      if (!d) {
        text(ctx, '空存档位', 120, y + 84, 28, { color: '#aaa08a', align: 'left' });
      } else {
        text(ctx, d.name, 120, y + 72, 28, { color: '#fff6d8', align: 'left', stroke: '#2a1605', strokeW: 4 });
        const timeStr = new Date(d.updatedAt).toLocaleString('zh-CN', { hour12: false });
        const battleTag = d.battle ? ' · 有中途战斗存档' : '';
        text(
          ctx,
          `进度：${d.completed.length}/${LEVELS.length} 关 · 植物：${d.plants.length}/8${battleTag}`,
          120, y + 106, 16, { color: '#f0dca8', align: 'left', bold: false },
        );
        text(ctx, `最近保存：${timeStr}`, 120, y + 128, 14, { color: '#c8b488', align: 'left', bold: false });
      }
    }

    for (const b of this.buttons) b.draw(ctx, this.game);

    if (this.statusT > 0 && this.statusMsg) {
      ctx.globalAlpha = Math.min(1, this.statusT);
      roundRect(ctx, VIEW_W / 2 - 240, VIEW_H - 60, 480, 40, 10);
      ctx.fillStyle = 'rgba(30, 70, 15, 0.9)';
      ctx.fill();
      text(ctx, this.statusMsg, VIEW_W / 2, VIEW_H - 40, 18, { color: '#e6ffaa' });
      ctx.globalAlpha = 1;
    }
  }
}
