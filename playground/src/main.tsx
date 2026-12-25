import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AlertTriangle,
  Bell,
  Boxes,
  Check,
  ChevronRight,
  CircleUserRound,
  Cpu,
  FileText,
  FolderKanban,
  Home,
  Layers3,
  Plus,
  Rocket,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wifi
} from 'lucide-react';
import {
  createTheme,
  ThemeProvider,
  SoAlert,
  SoAttachmentCard,
  SoAvatar,
  SoBadge,
  SoBreadcrumb,
  SoButton,
  SoCard,
  SoChatComposer,
  SoCheckbox,
  SoCheckboxGroup,
  SoCollapse,
  SoDatePicker,
  SoDescriptions,
  SoDivider,
  SoDrawer,
  SoDropdown,
  SoEmpty,
  SoField,
  SoInput,
  SoMenu,
  SoMessageHost,
  SoMobileNav,
  SoModal,
  SoModelPicker,
  SoPagination,
  SoPopconfirm,
  SoProgress,
  SoRadioGroup,
  SoResult,
  SoSegmented,
  SoSelect,
  SoSessionStatus,
  SoSkeleton,
  SoSpace,
  SoSpin,
  SoSteps,
  SoSwitch,
  SoTable,
  SoTabs,
  SoTag,
  SoTextarea,
  SoTimeline,
  SoTooltip,
  SoWorktable,
  message,
  useTheme
} from '../../src/index.js';
import type {
  SoChatComposerAccessOption,
  SoChatComposerAttachment,
  SoCheckboxValue,
  SoModelOption,
  SoTableColumn,
  SoTableSortOrder
} from '../../src/index.js';
import '../../src/styles/styles.css';
import './playground.css';

type AssetRow = {
  id: string;
  name: string;
  type: string;
  status: string;
  size: string;
};

const rows: AssetRow[] = [
  { id: 'AST-0142', name: '轨道维修站', type: '场景', status: '已发布', size: '128 MB' },
  { id: 'AST-0143', name: '边境哨兵', type: '角色', status: '处理中', size: '64 MB' },
  { id: 'AST-0144', name: '晨曦材质组', type: '材质', status: '草稿', size: '18 MB' }
];

const columns: SoTableColumn<AssetRow>[] = [
  { key: 'name', title: '资产名称', minWidth: 180, sortable: true },
  { key: 'type', title: '类型', width: 92 },
  { key: 'status', title: '状态', width: 100 },
  { key: 'size', title: '大小', width: 92, align: 'right' }
];

const themes: Array<{ key: string; label: string }> = [
  { key: 'ironcore', label: 'IRONCORE' },
  { key: 'nexus', label: 'NEXUS' },
  { key: 'daylight', label: 'DAYLIGHT' },
  { key: 'custom', label: 'CUSTOM' }
];

const modelOptions: SoModelOption[] = [
  {
    key: 'deepseek',
    label: 'DeepSeek-Flash',
    icon: <span className="playground__model-mark">DS</span>,
    badge: '上新',
    meta: '0.1×'
  },
  {
    key: 'glm',
    label: 'GLM-5.4',
    icon: <span className="playground__model-mark playground__model-mark--glm">G</span>,
    meta: '0.8×'
  }
];

const shotSrc =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="96"><rect width="160" height="96" fill="%23243449"/><path d="M0 70 L46 34 L92 66 L128 44 L160 70 L160 96 L0 96 Z" fill="%234f7fb8"/><circle cx="126" cy="24" r="11" fill="%23e8c46a"/></svg>';

const accessTiers: SoChatComposerAccessOption[] = [
  {
    key: 'ask',
    label: '每次询问',
    description: '每个写盘动作都要确认一次',
    icon: <Bell size={14} />
  },
  {
    key: 'auto',
    label: '自动审批',
    description: '读操作与工作区内写操作直接放行',
    icon: <Check size={14} />
  },
  {
    key: 'full',
    label: '完全访问',
    description: '含命令执行与外部请求，不再询问',
    icon: <ShieldCheck size={14} />,
    divider: true,
    danger: true
  }
];

function DemoField({
  label,
  children,
  error
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <SoField label={label} error={error} wide>
      {children}
    </SoField>
  );
}

function Playground({
  brand,
  onBrandChange
}: {
  brand: string;
  onBrandChange: (value: string) => void;
}) {
  const { theme, setTheme, mode, setMode } = useTheme();
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState<SoCheckboxValue[]>(['notify']);
  const [enabled, setEnabled] = useState(true);
  const [selectValue, setSelectValue] = useState<string | number | null>('scene');
  const [dateValue, setDateValue] = useState<number | null>(Date.now());
  const [tab, setTab] = useState('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortKey, setSortKey] = useState<string | null>('name');
  const [sortOrder, setSortOrder] = useState<SoTableSortOrder>('asc');
  const [radioValue, setRadioValue] = useState<string | number>('workspace');
  const [viewValue, setViewValue] = useState<string | number>('grid');
  const [menuSelected, setMenuSelected] = useState('assets');
  const [menuOpenKeys, setMenuOpenKeys] = useState<string[]>(['workspace']);
  const [collapseKeys, setCollapseKeys] = useState<string[]>(['details']);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [expandedRows, setExpandedRows] = useState<string[]>([]);
  const [tagVisible, setTagVisible] = useState(true);
  const [composerModel, setComposerModel] = useState('deepseek');
  const [composerAttachments, setComposerAttachments] = useState<SoChatComposerAttachment[]>([]);
  const [accessMode, setAccessMode] = useState('ask');
  const [recording, setRecording] = useState(false);
  const [replying, setReplying] = useState(false);
  const [sashWidth, setSashWidth] = useState<number | null>(null);

  function addComposerFiles(files: File[], origin: 'picker' | 'paste') {
    setComposerAttachments((current) => [
      ...current,
      ...files.map((file, index) => {
        const image = file.type.startsWith('image/');
        return {
          key: `${origin}-${file.name}-${Date.now()}-${current.length + index}`,
          name: file.name,
          src: image ? URL.createObjectURL(file) : undefined,
          kind: image ? ('image' as const) : ('file' as const),
          bytes: file.size,
          status: 'uploading' as const
        };
      })
    ]);
    message.info(`${origin === 'paste' ? '已粘贴' : '已选择'} ${files.length} 个文件`);
    window.setTimeout(() => {
      setComposerAttachments((current) =>
        current.map((item) => (item.status === 'uploading' ? { ...item, status: 'done' } : item))
      );
    }, 900);
  }

  function dropComposerAttachment(key: string) {
    setComposerAttachments((current) => {
      const target = current.find((item) => item.key === key);
      if (target?.src?.startsWith('blob:')) URL.revokeObjectURL(target.src);
      return current.filter((item) => item.key !== key);
    });
  }

  return (
    <div className="playground">
      <header className="playground__header">
        <div className="playground__brand">
          <span className="playground__mark"><Cpu size={18} /></span>
          <div>
            <strong>SPACEFORGE / REACT UI</strong>
            <span>三主题通用组件框架 · v0.1.0</span>
          </div>
        </div>
        <div className="playground__controls">
          <div className="playground__theme-switch" role="group" aria-label="主题选择">
            {themes.map((item) => (
              <button
                key={item.key}
                type="button"
                data-active={theme === item.key}
                onClick={() => {
                  setTheme(item.key);
                  setMode(item.key === 'daylight' ? 'light' : 'dark');
                }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className="playground__mode"
              disabled={theme === 'daylight'}
              title={theme === 'daylight' ? 'DAYLIGHT 仅支持浅色模式' : undefined}
              onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
            >
              {mode === 'dark' ? '深色' : '浅色'}
            </button>
          </div>
          {theme === 'custom' && (
            <label className="playground__brand-color">
              <input
                type="color"
                value={brand}
                onChange={(event) => onBrandChange(event.target.value)}
                aria-label="自定义主色"
              />
              <span>
                <b>CUSTOM TOKEN</b>
                <code>{brand}</code>
              </span>
            </label>
          )}
        </div>
      </header>

      <main className="playground__main">
        <section className="playground__hero">
          <div>
            <SoTag tone="primary" dot>REACT 18 / 19</SoTag>
            <h1>为创作工作流而生的界面原语</h1>
            <p>统一令牌、紧凑密度、键盘可达与三套品牌皮肤。安装后导入样式即可组合业务页面。</p>
            <div className="playground__install">npm install soforge-design</div>
          </div>
          <SoCard className="playground__system-card" title="SYSTEM ONLINE" description="主题、组件、类型与打包状态">
            <div className="playground__system-row"><span><ShieldCheck size={14} /> ACCESSIBLE</span><SoTag tone="success">READY</SoTag></div>
            <div className="playground__system-row"><span><Layers3 size={14} /> SEMANTIC TOKENS</span><b>--so-*</b></div>
            <div className="playground__system-row"><span><Boxes size={14} /> COMPONENTS</span><b>45</b></div>
          </SoCard>
        </section>

        <section className="playground__section">
          <div className="playground__section-title"><span>01</span><h2>按钮与操作状态</h2></div>
          <SoCard>
            <div className="playground__row playground__row--wrap">
              <SoButton variant="primary" leftIcon={<Plus size={15} />}>新建资产</SoButton>
              <SoButton variant="secondary">次级操作</SoButton>
              <SoButton variant="ghost">文字按钮</SoButton>
              <SoButton variant="danger">危险操作</SoButton>
              <SoButton size="small">小尺寸</SoButton>
              <SoButton size="large">大尺寸</SoButton>
              <SoButton
                variant="primary"
                loading={loading}
                onClick={() => {
                  setLoading(true);
                  window.setTimeout(() => setLoading(false), 900);
                }}
              >
                提交任务
              </SoButton>
              <SoButton disabled>不可用</SoButton>
              <SoTooltip content="执行一次只读状态检查">
                <SoButton variant="secondary" leftIcon={<Wifi size={14} />}>状态检查</SoButton>
              </SoTooltip>
            </div>
          </SoCard>
        </section>

        <section className="playground__section">
          <div className="playground__section-title"><span>02</span><h2>表单与输入</h2></div>
          <div className="playground__grid">
            <SoCard title="资产信息" description="外置标签、错误关联、受控值与键盘操作">
              <div className="playground__form-grid">
                <DemoField label="资产名称">
                  <SoInput placeholder="例如：轨道维修站" clearable defaultValue="轨道维修站" />
                </DemoField>
                <DemoField label="资产类型">
                  <SoSelect
                    value={selectValue}
                    onValueChange={setSelectValue}
                    options={[
                      { label: '场景', value: 'scene', description: '可编辑的三维空间' },
                      { label: '角色', value: 'character' },
                      { label: '材质', value: 'material' }
                    ]}
                    searchable
                    clearable
                  />
                </DemoField>
                <DemoField label="目标日期">
                  <SoDatePicker value={dateValue} onValueChange={setDateValue} />
                </DemoField>
                <DemoField label="版本号" error="版本号格式应为 major.minor.patch">
                  <SoInput defaultValue="1.0" invalid aria-invalid />
                </DemoField>
                <div className="playground__span-2">
                  <SoField label="任务说明" hint="描述资产用途、依赖与验收要求" wide>
                    <SoTextarea rows={3} showCount maxLength={160} placeholder="补充任务上下文…" />
                  </SoField>
                </div>
              </div>
              <div className="playground__form-footer">
                <SoCheckboxGroup
                  value={checked}
                  onValueChange={setChecked}
                  options={[
                    { label: '完成通知', value: 'notify' },
                    { label: '公开资产', value: 'public' }
                  ]}
                />
                <div className="playground__switch-row">
                  <span>自动同步</span>
                  <SoSwitch checked={enabled} onCheckedChange={setEnabled} label="自动同步" />
                </div>
              </div>
              <SoDivider />
              <div className="playground__form-footer">
                <SoRadioGroup
                  ariaLabel="资产可见范围"
                  value={radioValue}
                  onValueChange={setRadioValue}
                  options={[
                    { label: '工作区', value: 'workspace', description: '仅成员可见' },
                    { label: '公开', value: 'public', description: '所有人可查看' },
                    { label: '私密', value: 'private', disabled: true }
                  ]}
                />
                <SoSegmented
                  ariaLabel="资产视图"
                  value={viewValue}
                  onValueChange={setViewValue}
                  options={[
                    { label: '网格', value: 'grid' },
                    { label: '列表', value: 'list' }
                  ]}
                />
              </div>
            </SoCard>

            <SoCard title="选择与状态" description="复选、开关、加载与可关闭提示">
              <div className="playground__stack">
                <div className="playground__inline-controls"><SoCheckbox checked label="生成预览" /><SoCheckbox indeterminate label="部分选中" /></div>
                <SoSpin spinning label="正在同步资产…"><div className="playground__sync-box"><Rocket size={24} /><span>READY TO SYNC</span></div></SoSpin>
                <SoAlert type="warning" title="存储空间即将用尽" description="当前已使用 82%，请清理未使用的预览文件。" />
                <SoAlert type="success" title="令牌校验通过" description="所有组件仅消费语义颜色变量。" closable />
              </div>
            </SoCard>
          </div>
        </section>

        <section className="playground__section">
          <div className="playground__section-title"><span>03</span><h2>导航与数据</h2></div>
          <SoCard>
            <SoBreadcrumb
              ariaLabel="当前位置"
              items={[
                { key: 'home', title: '工作区', href: '#home' },
                { key: 'assets', title: '资产库', href: '#assets' },
                { key: 'current', title: '全部资产' }
              ]}
            />
            <SoTabs value={tab} onValueChange={setTab} items={[
              { key: 'overview', title: '资产总览', badge: 3 },
              { key: 'activity', title: '最近活动' },
              { key: 'settings', title: '工作区设置', disabled: true }
            ]}>
              {(activeTab) => <div className="playground__tab-panel">当前面板：{activeTab}</div>}
            </SoTabs>
            <SoSteps
              current={2}
              items={[
                { title: '创建', description: '填写资产信息' },
                { title: '处理', description: '生成与校验' },
                { title: '发布', description: '开放给使用者' }
              ]}
            />
            <div className="playground__row playground__row--between">
              <SoDropdown
                label="资产操作"
                items={[
                  { key: 'edit', label: '编辑资产', icon: <Settings2 size={14} /> },
                  { key: 'duplicate', label: '创建副本' },
                  { key: 'delete', label: '删除资产', danger: true, divider: true }
                ]}
                onSelect={(item) => message.info(`已选择：${item.key}`)}
              />
              <div className="playground__row">
                <SoTag tone="primary" dot>场景</SoTag>
                <SoTag tone="success">已发布</SoTag>
                <SoTag tone="warning">处理中</SoTag>
                <SoTag tone="danger">失败</SoTag>
                <SoTag mono>AST-0142</SoTag>
                <SoTag
                  tone="info"
                  visible={tagVisible}
                  onVisibleChange={setTagVisible}
                  onClose={() => message.info('标签已关闭')}
                  closable
                >
                  可关闭
                </SoTag>
                <SoTag tone="success" icon={<Check size={12} />} bordered>带边框</SoTag>
                <SoTag disabled closable>已锁定</SoTag>
              </div>
            </div>
            <div className="playground__table-wrap">
              <SoTable
                columns={columns}
                data={rows}
                rowKey="id"
                sortKey={sortKey}
                sortOrder={sortOrder}
                onSortChange={(key, order) => {
                  setSortKey(key);
                  setSortOrder(order);
                }}
                rowSelection={{
                  selectedRowKeys: selectedRows,
                  onChange: (keys) => setSelectedRows(keys.map(String)),
                  getCheckboxProps: (row) => ({ disabled: row.id === 'AST-0144' })
                }}
                expandable={{
                  expandedRowKeys: expandedRows,
                  onExpandedRowsChange: (keys) => setExpandedRows(keys.map(String)),
                  expandedRowRender: (row) => (
                    <SoSpace size="small" wrap>
                      <SoTag tone="primary" icon={<FileText size={12} />}>ID {row.id}</SoTag>
                      <span>负责人：SpaceMaker</span>
                      <span>最近更新：今天 09:30</span>
                    </SoSpace>
                  )
                }}
                striped
                hover
                maxHeight={260}
              />
            </div>
            <div className="playground__pagination">
              <SoPagination
                total={128}
                currentPage={page}
                pageSize={pageSize}
                onValueChange={({ page: nextPage, pageSize: nextSize }) => {
                  setPage(nextPage);
                  setPageSize(nextSize);
                }}
                align="right"
              />
            </div>
          </SoCard>
        </section>

        <section className="playground__section">
          <div className="playground__section-title"><span>04</span><h2>反馈与浮层</h2></div>
          <div className="playground__grid">
            <SoCard title="进度与占位" description="确定态、不确定态、空结果与骨架保持布局稳定">
              <div className="playground__stack">
                <SoProgress percent={72} showValue />
                <SoProgress percent={42} tone="success" showValue />
                <SoProgress showValue={false} label="不确定进度" />
                <SoEmpty
                  icon={<FolderKanban size={22} />}
                  title="还没有资产"
                  description="创建第一个资产后，可在这里查看处理与发布状态。"
                  action={<SoButton size="small" variant="secondary">创建资产</SoButton>}
                />
                <SoSkeleton lines={3} />
              </div>
            </SoCard>
            <SoCard title="弹窗、抽屉与消息" description="焦点陷阱、Escape、滚动锁与消息上限">
              <div className="playground__row playground__row--wrap">
                <SoButton variant="primary" onClick={() => setModalOpen(true)}>打开弹窗</SoButton>
                <SoButton variant="secondary" onClick={() => setDrawerOpen(true)}>打开抽屉</SoButton>
                <SoButton variant="ghost" onClick={() => message.success('资产发布成功')}>成功消息</SoButton>
                <SoButton variant="ghost" onClick={() => message.error('发布失败，请重试')}>错误消息</SoButton>
                <SoButton variant="ghost" onClick={() => message.loading('正在生成预览')}>加载消息</SoButton>
                <SoPopconfirm
                  title="确认发布资产？"
                  description="发布后工作区成员可以查看，本次操作会记录到活动日志。"
                  okText="确认发布"
                  placement="top"
                  onConfirm={async () => {
                    await new Promise<void>((resolve) => window.setTimeout(resolve, 800));
                    message.success('资产发布成功');
                  }}
                  onCancel={() => message.info('已取消发布')}
                >
                  <SoButton variant="danger" leftIcon={<Rocket size={14} />}>发布资产</SoButton>
                </SoPopconfirm>
              </div>
              <div className="playground__hint"><Check size={14} /> Tab 焦点不会离开浮层，关闭后归还触发按钮。</div>
            </SoCard>
          </div>
        </section>

        <section className="playground__section">
          <div className="playground__section-title"><span>05</span><h2>AI 会话与工作区</h2></div>
          <div className="playground__grid">
            <SoCard title="AI 会话输入" description="内建附件行、访问权限选择器与三态发送按钮">
              <div className="playground__stack">
                <SoChatComposer
                  voice
                  voiceMode="toggle"
                  recording={recording}
                  onRecordingChange={(next) => {
                    setRecording(next);
                    message.info(next ? '开始录音' : '录音结束');
                  }}
                  busy={replying}
                  onStop={() => {
                    setReplying(false);
                    message.info('已中断生成');
                  }}
                  accessOptions={accessTiers}
                  accessMode={accessMode}
                  onAccessModeChange={(key, option) => {
                    setAccessMode(key);
                    message.info(`访问权限已设为：${String(option.label)}`);
                  }}
                  accept="image/*,.pdf,.zip"
                  onAddFiles={addComposerFiles}
                  leading={
                    <SoButton
                      variant="ghost"
                      size="small"
                      className="playground__composer-icon"
                      aria-label="添加内容"
                      icon={<Plus size={16} />}
                      onClick={() => message.info('添加上下文')}
                    />
                  }
                  trailing={
                    <SoModelPicker
                      options={modelOptions}
                      value={composerModel}
                      detail="最大"
                      onValueChange={(option) => {
                        setComposerModel(option.key);
                        message.info(`已切换模型：${String(option.label)}`);
                      }}
                      onManage={() => message.info('打开模型管理')}
                    />
                  }
                  attachments={composerAttachments}
                  onRemoveAttachment={dropComposerAttachment}
                  onSubmit={(value) => {
                    const count = composerAttachments.length;
                    composerAttachments.forEach((item) => {
                      if (item.src?.startsWith('blob:')) URL.revokeObjectURL(item.src);
                    });
                    setComposerAttachments([]);
                    setReplying(true);
                    window.setTimeout(() => setReplying(false), 1600);
                    message.success(
                      value.trim() ? `已发送：${value.trim()}` : `已发送 ${count} 个附件`
                    );
                  }}
                />
                <div className="playground__hint">
                  <Sparkles size={14} /> 粘贴截图或点回形针都进同一条 `onAddFiles` 通道（origin 区分两者）；访问权限档位由 `accessOptions` 提供，库不内置档位内容；发送位按 busy → 录音 → 上箭头 取优先级，麦克风是独立按钮。
                </div>
                <div className="playground__row playground__row--wrap">
                  <SoAttachmentCard name="巡检报告.pdf" kind="file" bytes={1536000} />
                  <SoAttachmentCard name="big-dataset.zip" kind="file" bytes={82315212} mediaSize={88} status="uploading" />
                  <SoAttachmentCard
                    name="scene-export.fbx"
                    kind="file"
                    bytes={24117248}
                    status="error"
                    onRemove={() => message.info('已移除 scene-export.fbx')}
                  />
                  <SoAttachmentCard name="screenshot.png" src={shotSrc} onPreview={() => message.info('放大交给消费者')} />
                </div>
              </div>
            </SoCard>
            <SoCard title="工作区会话状态" description="环境、工作区、分支与用量进度">
              <div className="playground__session-bar">
                <SoSessionStatus
                  environment="本地"
                  workspace="soforge-harness"
                  branch="main"
                  percent={81}
                />
              </div>
              <div className="playground__hint">
                <Layers3 size={14} /> 环境与分支图标可替换；percent 驱动右侧的 SoProgress。
              </div>
            </SoCard>
          </div>
        </section>

        <section className="playground__section">
          <div className="playground__section-title"><span>06</span><h2>扩展组件总览</h2></div>
          <div className="playground__grid">
            <SoCard title="菜单与气泡确认" description="递归导航、受控展开、键盘移动与非模态确认">
              <div className="playground__stack">
                <SoMenu
                  mode="vertical"
                  ariaLabel="工作区菜单"
                  selectedKey={menuSelected}
                  onSelect={(item) => {
                    setMenuSelected(item.key);
                    message.info(`已选择：${String(item.label)}`);
                  }}
                  openKeys={menuOpenKeys}
                  onOpenChange={setMenuOpenKeys}
                  items={[
                    {
                      key: 'workspace',
                      label: '工作区',
                      icon: <FolderKanban size={15} />,
                      children: [
                        { key: 'assets', label: '资产库', badge: '128' },
                        { key: 'members', label: '成员管理' },
                        { key: 'archive', label: '已归档', disabled: true }
                      ]
                    },
                    { key: 'settings', label: '工作区设置', icon: <Settings2 size={15} /> },
                    { key: 'divider', label: '', divider: true },
                    { key: 'delete', label: '删除工作区', icon: <Trash2 size={15} />, danger: true }
                  ]}
                />
                <SoDivider orientation="left">水平菜单</SoDivider>
                <SoMenu
                  mode="horizontal"
                  ariaLabel="水平菜单"
                  defaultSelectedKey="overview"
                  items={[
                    { key: 'overview', label: '总览' },
                    { key: 'reports', label: '报表' },
                    {
                      key: 'admin',
                      label: '管理',
                      children: [
                        { key: 'permissions', label: '权限设置' },
                        { key: 'audit', label: '审计日志' }
                      ]
                    }
                  ]}
                />
                <SoSpace wrap>
                  <SoPopconfirm title="移除该成员？" description="移除后对方将无法访问此工作区。" okText="移除" okVariant="danger" placement="bottom">
                    <SoButton variant="secondary" size="small">移除成员</SoButton>
                  </SoPopconfirm>
                  <SoPopconfirm title="重新同步资产？" description="只会刷新元数据，不会覆盖本地修改。" okText="开始同步" placement="bottom">
                    <SoButton variant="ghost" size="small">重新同步</SoButton>
                  </SoPopconfirm>
                </SoSpace>
              </div>
            </SoCard>

            <SoCard title="折叠面板与时间线" description="手风琴、销毁内容、反向排序与进行中状态">
              <div className="playground__stack">
                <SoCollapse
                  ariaLabel="资产详情"
                  activeKey={collapseKeys}
                  onChange={setCollapseKeys}
                  items={[
                    { key: 'details', title: '基础信息', label: '3 项', children: '资产编号 AST-0142，当前版本 v1.4.0，所有者为 SpaceMaker。' },
                    { key: 'history', title: '版本记录', children: 'v1.4.0 修复材质引用；v1.3.2 更新碰撞体。' },
                    { key: 'locked', title: '权限设置', disabled: true, children: '仅管理员可修改。' }
                  ]}
                />
                <SoTimeline
                  items={[
                    { key: 'created', title: '创建资产', label: '11 月 25 日 10:20', tone: 'success' },
                    { key: 'reviewed', title: '完成审核', label: '11 月 26 日 16:40', content: '技术审核与内容审核均已通过。', tone: 'primary' },
                    { key: 'published', title: '发布到工作区', label: '等待执行', tone: 'default' }
                  ]}
                  pending="正在等待下一次发布窗口"
                  reverse
                />
              </div>
            </SoCard>
          </div>

          <div className="playground__grid playground__grid--secondary">
            <SoCard title="描述列表" description="跨列、边框与移动端单列布局">
              <SoDescriptions
                columns={2}
                bordered
                title="资产元数据"
                extra={<SoTag tone="primary">v1.4.0</SoTag>}
                items={[
                  { key: 'id', label: '资产编号', children: 'AST-0142' },
                  { key: 'type', label: '资产类型', children: '场景' },
                  { key: 'owner', label: '所有者', children: 'SpaceMaker' },
                  { key: 'status', label: '状态', children: <SoTag tone="success">已发布</SoTag> },
                  { key: 'description', label: '描述', span: 2, children: '用于轨道设施巡检与维修训练的交互式三维场景。' }
                ]}
              />
            </SoCard>

            <SoCard title="身份、标记与结果" description="头像回退、徽标、间距、标签、空态与结果页">
              <div className="playground__stack">
                <SoSpace size="small">
                  <SoAvatar size="large" shape="rounded" icon={<CircleUserRound size={22} />} status="online" statusLabel="在线" />
                  <SoAvatar size="default" fallback="SF" status="away" />
                  <SoAvatar size="small" fallback="杨" shape="square" status="busy" />
                  <SoBadge count={128} max={99} tone="danger"><SoButton variant="ghost" size="small" leftIcon={<Bell size={14} />}>通知</SoButton></SoBadge>
                  <SoBadge dot tone="primary" ariaLabel="有新动态"><Sparkles size={18} /></SoBadge>
                </SoSpace>
                <SoDivider dashed />
                <SoSpace wrap split={<span>·</span>}>
                  <SoTag tone="primary" dot>进行中</SoTag>
                  <SoTag tone="info" bordered>高优先级</SoTag>
                  <SoTag tone="default" mono>SF-1064</SoTag>
                </SoSpace>
                <SoEmpty preset="filter" size="small" description="调整筛选条件后再试。" action={<SoButton variant="ghost" size="small">清空筛选</SoButton>} />
                <SoResult status="404" title="没有找到该资产" description="资产可能已移动或归档，请返回资产库重新选择。" extra={<SoButton variant="secondary" size="small">返回资产库</SoButton>} />
              </div>
            </SoCard>
          </div>
        </section>

        <section className="playground__section playground__mobile-section">
          <div className="playground__section-title"><span>07</span><h2>移动触控</h2></div>
          <div className="playground__mobile-preview">
            <div className="playground__mobile-top"><span>09:41</span><span><Wifi size={13} /> 100%</span></div>
            <div className="playground__mobile-body">
              <SoTag tone="primary">工作区</SoTag>
              <h3>下午好，创作者</h3>
              <SoInput placeholder="搜索资产" />
              <SoSegmented
                block
                ariaLabel="移动端资产视图"
                defaultValue="recent"
                options={[
                  { label: '最近使用', value: 'recent' },
                  { label: '我的收藏', value: 'favorites' },
                  { label: '全部资产', value: 'all' }
                ]}
              />
              <SoButton variant="primary" block leftIcon={<Sparkles size={16} />}>开始创作</SoButton>
              <SoCard title="继续处理" description="边境哨兵 · 角色">
                <SoProgress percent={64} showValue />
              </SoCard>
              <SoAlert type="info" title="同步完成" description="3 个资产已更新。" />
            </div>
            <SoMobileNav
              value="home"
              items={[
                { key: 'home', label: '首页', icon: <Home size={19} /> },
                { key: 'projects', label: '项目', icon: <FolderKanban size={19} /> },
                { key: 'assets', label: '资产', icon: <Layers3 size={19} /> },
                { key: 'profile', label: '我的', icon: <CircleUserRound size={19} /> }
              ]}
            />
          </div>
        </section>
        <section className="playground__section">
          <div className="playground__section-title"><span>08</span><h2>工作区排版与可拖动侧栏</h2></div>
          <div className="playground__stack">
            <SoWorktable
              resizable
              defaultAsideWidth={220}
              minAsideWidth={180}
              maxAsideWidth={420}
              onAsideWidthChange={setSashWidth}
              style={{ height: 340 }}
              header={
                <>
                  <SoTag tone="primary">资产库</SoTag>
                  <span style={{ fontSize: 11 }}>128 个资产 · 3 个处理中</span>
                </>
              }
              aside={
                <SoMenu
                  mode="vertical"
                  ariaLabel="工作区侧栏"
                  selectedKey={menuSelected}
                  onSelect={(item) => setMenuSelected(item.key)}
                  items={[
                    { key: 'assets', label: '资产库', icon: <FolderKanban size={15} />, badge: '128' },
                    { key: 'members', label: '成员管理', icon: <CircleUserRound size={15} /> },
                    { key: 'settings', label: '工作区设置', icon: <Settings2 size={15} /> },
                    { key: 'archive', label: '已归档', icon: <Boxes size={15} /> }
                  ]}
                />
              }
              main={
                <SoTable
                  size="small"
                  columns={columns}
                  data={rows}
                  rowKey="id"
                  expandable={{
                    expandedRowKeys: expandedRows,
                    onExpandedRowsChange: (keys) => setExpandedRows(keys.map(String)),
                    expandedRowRender: (row) => <span style={{ fontSize: 12 }}>{row.name} 的构建产物与依赖清单。</span>
                  }}
                />
              }
            />
            <div className="playground__hint">
              <Layers3 size={14} /> 按住分隔条拖动调宽（180–420px 钳制），双击复位，聚焦后 ← / → 走 8px、Shift 加速到 32px、Home / End 贴边界；
              onAsideWidthChange 最近回报的宽度是 <b>{sashWidth ?? 220}px</b>。
            </div>
            <SoWorktable
              asideWidth={200}
              style={{ height: 220 }}
              header={<span style={{ fontSize: 11 }}>固定 200px 侧栏：未开启 resizable，DOM 里没有 separator</span>}
              aside={
                <SoTimeline
                  items={[{ key: 'ship', title: '发布 0.3.1', content: '轨道维修站' }, { key: 'sync', title: '同步素材', content: '边境哨兵' }]}
                />
              }
              main={<SoEmpty preset="data" />}
            />
          </div>
        </section>

      </main>

      <footer className="playground__footer"><span>soforge-design</span><span>语义令牌 · 可访问交互 · npm ready</span></footer>

      <SoModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="发布资产"
        description="发布后工作区成员可以查看并使用该资产。"
        confirmText="发布"
        onConfirm={() => {
          message.success('发布成功');
          setModalOpen(false);
        }}
      >
        <div className="playground__confirm-row"><AlertTriangle size={18} /><span>请确认资产不包含未授权的第三方内容。</span></div>
      </SoModal>
      <SoDrawer open={drawerOpen} onOpenChange={setDrawerOpen} title="发布设置" size="large">
        <div className="playground__stack">
          <SoField label="可见范围"><SoSelect defaultValue="workspace" options={[{ label: '工作区成员', value: 'workspace' }, { label: '公开', value: 'public' }]} /></SoField>
          <SoField label="版本说明"><SoTextarea rows={4} placeholder="记录本次发布内容" /></SoField>
          <SoButton leftIcon={<ChevronRight size={14} />}>保存设置</SoButton>
        </div>
      </SoDrawer>
      <SoMessageHost />
    </div>
  );
}

export default function App() {
  const [brand, setBrand] = useState('#e0567a');
  const customThemes = useMemo(
    () => [createTheme({ name: 'custom', extends: 'ironcore', colors: { primary: brand } })],
    [brand]
  );

  return (
    <ThemeProvider defaultTheme="ironcore" themes={customThemes}>
      <Playground brand={brand} onBrandChange={setBrand} />
    </ThemeProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
