// 基于 DOM 的弹窗（文本输入、确认、文件选择），画布难以实现原生输入框

function root(): HTMLElement {
  return document.getElementById('modal-root')!;
}

function open(build: (box: HTMLDivElement, close: () => void) => void): void {
  const mask = document.createElement('div');
  mask.className = 'modal-mask';
  const box = document.createElement('div');
  box.className = 'modal-box';
  mask.appendChild(box);
  root().appendChild(mask);
  const close = () => mask.remove();
  build(box, close);
}

export function promptText(title: string, initial = '', maxLen = 12): Promise<string | null> {
  return new Promise((resolve) => {
    open((box, close) => {
      const h = document.createElement('h3');
      h.textContent = title;
      const input = document.createElement('input');
      input.value = initial;
      input.maxLength = maxLen;
      input.placeholder = '请输入名字';
      const actions = document.createElement('div');
      actions.className = 'modal-actions';
      const ok = document.createElement('button');
      ok.textContent = '确定';
      const cancel = document.createElement('button');
      cancel.textContent = '取消';
      cancel.className = 'secondary';
      actions.append(ok, cancel);
      box.append(h, input, actions);
      const done = (v: string | null) => {
        close();
        resolve(v);
      };
      ok.onclick = () => {
        const v = input.value.trim();
        if (!v) {
          input.focus();
          return;
        }
        done(v);
      };
      cancel.onclick = () => done(null);
      input.onkeydown = (e) => {
        if (e.key === 'Enter') ok.click();
        if (e.key === 'Escape') cancel.click();
      };
      setTimeout(() => {
        input.focus();
        input.select();
      }, 30);
    });
  });
}

export function confirmBox(title: string, message: string, okText = '确定', cancelText = '取消'): Promise<boolean> {
  return new Promise((resolve) => {
    open((box, close) => {
      const h = document.createElement('h3');
      h.textContent = title;
      const p = document.createElement('div');
      p.textContent = message;
      p.style.textAlign = 'center';
      p.style.fontSize = '17px';
      p.style.whiteSpace = 'pre-line';
      const actions = document.createElement('div');
      actions.className = 'modal-actions';
      const ok = document.createElement('button');
      ok.textContent = okText;
      actions.append(ok);
      if (cancelText) {
        const cancel = document.createElement('button');
        cancel.textContent = cancelText;
        cancel.className = 'secondary';
        cancel.onclick = () => {
          close();
          resolve(false);
        };
        actions.append(cancel);
      }
      box.append(h, p, actions);
      ok.onclick = () => {
        close();
        resolve(true);
      };
    });
  });
}

export function pickJsonFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => resolve(null);
      reader.readAsText(f);
    };
    input.click();
  });
}
