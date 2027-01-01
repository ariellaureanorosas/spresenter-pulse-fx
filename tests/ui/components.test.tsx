// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  Card,
  ColorField,
  ConfirmDialog,
  cx,
  ModePicker,
  Notice,
  RangeControl,
  SelectField,
  TargetPicker,
  ToastStack,
  ToggleRow,
} from '../../src/ui/components/ui';

const user = userEvent.setup();
afterEach(cleanup);

describe('cx', () => {
  it('junta classes ignorando valores falsos', () => {
    expect(cx('a', false, null, undefined, 'b')).toBe('a b');
    expect(cx()).toBe('');
  });
});

describe('primitivos', () => {
  it('Card mostra kicker, título, ação e conteúdo', () => {
    render(
      <Card kicker="Saída" title="Destino" action={<span>ação</span>}>
        corpo
      </Card>,
    );
    expect(screen.getByRole('heading', { name: 'Destino' })).toBeInTheDocument();
    expect(screen.getByText('Saída')).toBeInTheDocument();
    expect(screen.getByText('corpo')).toBeInTheDocument();
  });

  it('Button dispara clique e respeita disabled', async () => {
    const onClick = vi.fn();
    render(
      <>
        <Button variant="primary" onClick={onClick}>
          Aplicar
        </Button>
        <Button disabled onClick={onClick}>
          Travado
        </Button>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    await user.click(screen.getByRole('button', { name: 'Travado' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Badge e Notice expõem o tom pelo papel acessível', () => {
    render(
      <>
        <Badge tone="success" dot>
          Online
        </Badge>
        <Notice tone="danger" title="Erro">
          algo quebrou
        </Notice>
        <Notice tone="info">só um aviso</Notice>
      </>,
    );
    expect(screen.getByText('Online')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('algo quebrou');
    expect(screen.getByRole('status')).toHaveTextContent('só um aviso');
  });
});

describe('campos', () => {
  it('SelectField reporta a nova opção', async () => {
    const onChange = vi.fn();
    render(
      <SelectField label="Saída" value="0" onChange={onChange} hint="dica">
        <option value="0">Principal</option>
        <option value="1">Telão</option>
      </SelectField>,
    );
    await user.selectOptions(screen.getByRole('combobox'), '1');
    expect(onChange).toHaveBeenCalledWith('1');
    expect(screen.getByText('dica')).toBeInTheDocument();
  });

  it('RangeControl formata o valor e reporta números', () => {
    const onChange = vi.fn();
    render(
      <RangeControl
        label="Frequência"
        value={2}
        min={0.5}
        max={20}
        step={0.5}
        onChange={onChange}
        formatValue={(v) => `${v} Hz`}
        minLabel="0,5"
        maxLabel="20"
      />,
    );
    expect(screen.getByText('2 Hz')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Frequência'), { target: { value: '3.5' } });
    expect(onChange).toHaveBeenCalledWith(3.5);
  });

  it('ToggleRow alterna como switch acessível', async () => {
    const onChange = vi.fn();
    render(
      <ToggleRow label="Trava de 3 Hz" description="limita" checked={false} onChange={onChange} />,
    );
    const toggle = screen.getByRole('switch', { name: 'Trava de 3 Hz' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('ColorField aplica cor rápida e marca a ativa', async () => {
    const onChange = vi.fn();
    render(<ColorField value="#35e0ff" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Usar cor #35e0ff' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Usar cor #ff3b5c' }));
    expect(onChange).toHaveBeenCalledWith('#ff3b5c');
  });

  it('ModePicker e TargetPicker reportam a escolha', async () => {
    const onMode = vi.fn();
    const onTarget = vi.fn();
    render(
      <>
        <ModePicker value="strobe" onChange={onMode} />
        <TargetPicker value="full" onChange={onTarget} />
      </>,
    );
    await user.click(screen.getByRole('button', { name: /pulse/i }));
    expect(onMode).toHaveBeenCalledWith('pulse');
    await user.click(screen.getByRole('button', { name: /moldura/i }));
    expect(onTarget).toHaveBeenCalledWith('frame');
  });
});

describe('ConfirmDialog', () => {
  const request = {
    action: 'apply' as const,
    message: 'A camada já tem conteúdo.',
    output: '0',
    layer: 5,
  };

  it('não renderiza sem pedido', () => {
    render(<ConfirmDialog request={null} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('confirma, cancela e fecha com Escape', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog request={request} onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole('alertdialog')).toHaveTextContent('A camada já tem conteúdo.');
    await user.click(screen.getByRole('button', { name: 'Substituir e aplicar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('ToastStack', () => {
  it('não renderiza vazio e dispensa pelo botão', async () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<ToastStack items={[]} onDismiss={onDismiss} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    rerender(
      <ToastStack
        items={[
          { id: 1, level: 'success', message: 'Aplicado' },
          { id: 2, level: 'error', message: 'Falhou' },
        ]}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou');
    await user.click(screen.getAllByRole('button', { name: 'Fechar aviso' })[0]);
    expect(onDismiss).toHaveBeenCalledWith(1);
  });
});
