const { useState, useMemo, useEffect } = React;
const {
  Layout, Menu, Table, Button, Modal, Form, Input, InputNumber, Select,
  DatePicker, Space, Popconfirm, message, Card, Row, Col, Statistic, Tag, Typography,
  Divider, Timeline, Alert, AutoComplete
} = antd;
const { Header, Sider, Content } = Layout;
const { RangePicker } = DatePicker;
const { Title, Paragraph, Text } = Typography;

// ============ 模拟数据 ============
let _id = 100;
const nextId = () => ++_id;

// 危废 8 位标准代码（一个代码可对应多种物料，品类按物料逐条维护）
const codeOptions = [
  { value: '900-249-08', label: '900-249-08（废机油、废液压油、废齿轮油、废切削油）' },
  { value: '900-210-08', label: '900-210-08（油泥、油污抹布、油手套、含油棉纱）' },
  { value: '900-252-12', label: '900-252-12（废油漆渣、废稀释剂、喷漆水帘渣、调漆废液）' },
  { value: '900-299-12', label: '900-299-12（沾染油漆的废抹布、废过滤棉）' },
  { value: '900-041-49', label: '900-041-49（废机油桶、废油漆桶等带残留危废的空桶）' },
  { value: '900-047-49', label: '900-047-49（沾染危废的废塑料、废包装物、废过滤材料）' },
  { value: '900-048-49', label: '900-048-49（废活性炭）' },
  { value: '336-100-34', label: '336-100-34（废盐酸、废硫酸、除锈废酸液）' },
  { value: '336-101-35', label: '336-101-35（废氢氧化钠、除油废碱液）' },
];

// 危废品类（物料级）
const initialCategories = [
  { id: 1, name: '废机油', code: '900-249-08', package: '密封铁桶' },
  { id: 2, name: '油污抹布', code: '900-210-08', package: '防渗塑料袋' },
  { id: 3, name: '废油漆渣', code: '900-252-12', package: '专用危废周转箱' },
  { id: 4, name: '废油漆桶', code: '900-041-49', package: '专用危废周转箱' },
  { id: 5, name: '废活性炭', code: '900-048-49', package: '防渗塑料袋' },
  { id: 6, name: '废盐酸', code: '336-100-34', package: '防渗吨桶' },
];

const initialGen = [
  { id: 11, date: '2026-05-03', name: '废机油', code: '900-249-08', amount: 25.50, process: '设备维护', pkg: '密封铁桶', worker: '张三', manager: '李环保' },
  { id: 12, date: '2026-05-10', name: '废油漆渣', code: '900-252-12', amount: 18.00, process: '喷漆工序', pkg: '专用危废周转箱', worker: '王五', manager: '李环保' },
  { id: 13, date: '2026-05-15', name: '废机油', code: '900-249-08', amount: 30.20, process: '设备维护', pkg: '密封铁桶', worker: '张三', manager: '李环保' },
  { id: 14, date: '2026-06-02', name: '废活性炭', code: '900-048-49', amount: 45.00, process: '废气处理', pkg: '防渗塑料袋', worker: '赵六', manager: '李环保' },
];

const initialIn = [
  { id: 21, date: '2026-05-04', name: '废机油', code: '900-249-08', amount: 25.50, area: 'A区1号库', handler: '陈仓管', checker: '李环保' },
  { id: 22, date: '2026-05-11', name: '废油漆渣', code: '900-252-12', amount: 18.00, area: 'A区2号库', handler: '陈仓管', checker: '李环保' },
  { id: 23, date: '2026-05-16', name: '废机油', code: '900-249-08', amount: 30.20, area: 'A区1号库', handler: '陈仓管', checker: '李环保' },
];

const initialOut = [
  { id: 31, date: '2026-05-20', name: '废机油', code: '900-249-08', amount: 40.00, orderNo: 'TR2026052001', transport: '环运物流公司', handler: '陈仓管', dispose: '绿源环保处置公司' },
  { id: 32, date: '2026-05-25', name: '废油漆渣', code: '900-252-12', amount: 18.00, orderNo: 'TR2026052501', transport: '环运物流公司', handler: '陈仓管', dispose: '绿源环保处置公司' },
];

// 包装方式：如实填写（下拉为常见方式，可自定义输入）
const packageOptions = ['防渗塑料袋', '专用危废周转箱', '密封铁桶', '防渗吨桶'];

// ============ 公共组件 ============
// 初始化 dayjs 插件（DatePicker 需要）
if (window.dayjs) {
  ['customParseFormat','weekday','localeData','weekOfYear','weekYear','advancedFormat'].forEach(p => {
    if (window[p] && typeof window[p] === 'object' && dayjs.extend) {
      try { dayjs.extend(window[p]); } catch(e) {}
    }
  });
}

function PageHeader({ title, desc }) {
  return (
    <div className="page-header">
      <h2>{title}</h2>
      {desc && <div className="desc">{desc}</div>}
    </div>
  );
}

// 导出CSV（模拟导出Excel）
function exportCSV(filename, columns, rows) {
  const header = columns.map(c => c.title).join(',');
  const body = rows.map(r => columns.map(c => {
    let v = r[c.dataIndex];
    if (v == null) v = '';
    v = String(v).replace(/"/g, '""');
    return /[",\n]/.test(v) ? `"${v}"` : v;
  }).join(',')).join('\n');
  const bom = '﻿';
  const blob = new Blob([bom + header + '\n' + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename + '.csv';
  a.click();
  URL.revokeObjectURL(url);
  message.success('导出成功');
}

// ============ 危废品类维护 ============
function CategoryPage() {
  const [data, setData] = useState(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const columns = [
    { title: '序号', dataIndex: 'id', width: 80, render: (_, __, i) => i + 1 },
    { title: '危废名称', dataIndex: 'name' },
    { title: '危废代码', dataIndex: 'code' },
    { title: '默认包装方式', dataIndex: 'package' },
    {
      title: '操作', width: 150, render: (_, record) => (
        <Space>
          <a onClick={() => onEdit(record)}>编辑</a>
          <Popconfirm title="确认删除该品类？" onConfirm={() => onDelete(record.id)}>
            <a style={{ color: '#ff4d4f' }}>删除</a>
          </Popconfirm>
        </Space>
      )
    },
  ];

  const onAdd = () => { setEditing(null); form.resetFields(); setOpen(true); };
  const onEdit = (r) => { setEditing(r); form.setFieldsValue({ ...r, date: r.date ? dayjs(r.date) : undefined }); setOpen(true); };
  const onDelete = (id) => { setData(data.filter(d => d.id !== id)); message.success('删除成功'); };

  const onSave = async () => {
    const values = await form.validateFields();
    if (editing) {
      setData(data.map(d => d.id === editing.id ? { ...d, ...values } : d));
      message.success('修改成功');
    } else {
      setData([...data, { id: nextId(), ...values }]);
      message.success('新增成功');
    }
    setOpen(false);
  };

  return (
    <div>
      <PageHeader title="危废品类维护" desc="维护危废物料名称、8位标准代码及默认包装方式，供各记录表单下拉选择联动使用。一个代码可对应多种物料，按物料逐条维护。" />
      <div className="toolbar">
        <Space></Space>
        <Space>
          <Button onClick={() => exportCSV('危废品类', columns, data)}>导出</Button>
          <Button type="primary" onClick={onAdd}>新增</Button>
        </Space>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} pagination={{ pageSize: 20 }} />
      <Modal title={editing ? '编辑品类' : '新增品类'} open={open} onOk={onSave} onCancel={() => setOpen(false)} destroyOnClose width={560}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="危废名称（物料）" rules={[{ required: true, message: '请输入危废名称' }]}>
            <Input placeholder="如：废机油（一个代码可对应多种物料，逐条维护）" />
          </Form.Item>
          <Form.Item name="code" label="危废 8 位标准代码" rules={[{ required: true, message: '请选择危废代码' }]}>
            <Select showSearch optionFilterProp="label" options={codeOptions} placeholder="选择标准代码（如 900-249-08）" />
          </Form.Item>
          <Form.Item name="package" label="默认包装方式（如实填写，可选可输入）">
            <AutoComplete options={packageOptions.map(p => ({ value: p }))} placeholder="如：防渗塑料袋 / 专用危废周转箱 / 密封铁桶 / 防渗吨桶" filterOption={(iv, opt) => (opt.value || '').includes(iv)} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// ============ 危废产生记录 ============
function GenPage() {
  const [data, setData] = useState(initialGen);
  const [cats] = useState(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState({});

  const columns = [
    { title: '序号', width: 70, render: (_, __, i) => i + 1 },
    { title: '产生日期', dataIndex: 'date' },
    { title: '危废名称', dataIndex: 'name' },
    { title: '危废代码', dataIndex: 'code' },
    { title: '产生量(kg)', dataIndex: 'amount', align: 'right' },
    { title: '产生工序', dataIndex: 'process' },
    { title: '包装方式', dataIndex: 'pkg' },
    { title: '操作工', dataIndex: 'worker' },
    { title: '环保管理员', dataIndex: 'manager' },
    {
      title: '操作', width: 140, render: (_, record) => (
        <Space>
          <a onClick={() => onEdit(record)}>编辑</a>
          <Popconfirm title="确认删除该记录？" onConfirm={() => onDelete(record.id)}>
            <a style={{ color: '#ff4d4f' }}>删除</a>
          </Popconfirm>
        </Space>
      )
    },
  ];

  const filtered = useMemo(() => data.filter(r => {
    if (filters.name && r.name !== filters.name) return false;
    if (filters.process && !(r.process || '').includes(filters.process)) return false;
    if (filters.range && filters.range.length === 2) {
      const d = r.date;
      if (d < filters.range[0] || d > filters.range[1]) return false;
    }
    return true;
  }), [data, filters]);

  const onAdd = () => { setEditing(null); form.resetFields(); setOpen(true); };
  const onEdit = (r) => { setEditing(r); form.setFieldsValue({ ...r, date: r.date ? dayjs(r.date) : undefined }); setOpen(true); };
  const onDelete = (id) => { setData(data.filter(d => d.id !== id)); message.success('删除成功'); };

  const onNameChange = (name) => {
    const c = cats.find(x => x.name === name);
    if (c) {
      form.setFieldsValue({ code: c.code, pkg: c.package });
    }
  };

  const onSave = async () => {
    const values = await form.validateFields();
    values.date = values.date.format('YYYY-MM-DD');
    if (editing) {
      setData(data.map(d => d.id === editing.id ? { ...d, ...values } : d));
      message.success('修改成功');
    } else {
      setData([...data, { id: nextId(), ...values }]);
      message.success('新增成功');
    }
    setOpen(false);
  };

  return (
    <div>
      <PageHeader title="危废产生记录" desc="记录各工序危险废物的产生情况。" />
      <div className="toolbar">
        <Space wrap>
          <RangePicker onChange={(v, s) => setFilters(f => ({ ...f, range: s[0] ? s : null }))} />
          <Select allowClear placeholder="危废名称" style={{ width: 140 }} options={cats.map(c => ({ label: c.name, value: c.name }))} onChange={v => setFilters(f => ({ ...f, name: v }))} />
          <Input allowClear placeholder="产生工序" style={{ width: 140 }} onChange={e => setFilters(f => ({ ...f, process: e.target.value }))} />
        </Space>
        <Space>
          <Button onClick={() => exportCSV('危废产生记录', columns, filtered)}>导出</Button>
          <Button type="primary" onClick={onAdd}>新增</Button>
        </Space>
      </div>
      <Table rowKey="id" columns={columns} dataSource={filtered} pagination={{ pageSize: 20 }} size="middle" />
      <Modal title={editing ? '编辑产生记录' : '新增产生记录'} open={open} onOk={onSave} onCancel={() => setOpen(false)} destroyOnClose width={520}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="date" label="产生日期" rules={[{ required: true, message: '请选择日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="process" label="产生工序" rules={[{ required: true, message: '请输入产生工序' }]}>
                <Input placeholder="如：设备维护" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="name" label="危废名称" rules={[{ required: true, message: '请选择危废名称' }]}>
                <Select placeholder="选择危废" options={cats.map(c => ({ label: c.name, value: c.name }))} onChange={onNameChange} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="code" label="危废代码">
                <Input className="readonly-code" readOnly placeholder="选择危废名称自动带出" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="amount" label="产生量(kg)" rules={[{ required: true, message: '请输入产生量' }]}>
                <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="pkg" label="包装方式" rules={[{ required: true, message: '请选择或输入包装方式' }]}>
                <AutoComplete options={packageOptions.map(p => ({ value: p }))} placeholder="如实填写，可选可输入" filterOption={(iv, opt) => (opt.value || '').includes(iv)} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="worker" label="操作工"><Input /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="manager" label="环保管理员"><Input /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

// ============ 危废入库记录 ============
function InPage() {
  const [data, setData] = useState(initialIn);
  const [cats] = useState(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState({});

  const columns = [
    { title: '序号', width: 70, render: (_, __, i) => i + 1 },
    { title: '入库日期', dataIndex: 'date' },
    { title: '危废名称', dataIndex: 'name' },
    { title: '危废代码', dataIndex: 'code' },
    { title: '入库量(kg)', dataIndex: 'amount', align: 'right' },
    { title: '存放区域', dataIndex: 'area' },
    { title: '经办人', dataIndex: 'handler' },
    { title: '核对人', dataIndex: 'checker' },
    {
      title: '操作', width: 140, render: (_, record) => (
        <Space>
          <a onClick={() => onEdit(record)}>编辑</a>
          <Popconfirm title="确认删除该记录？" onConfirm={() => onDelete(record.id)}>
            <a style={{ color: '#ff4d4f' }}>删除</a>
          </Popconfirm>
        </Space>
      )
    },
  ];

  const filtered = useMemo(() => data.filter(r => {
    if (filters.name && r.name !== filters.name) return false;
    if (filters.range && filters.range.length === 2) {
      if (r.date < filters.range[0] || r.date > filters.range[1]) return false;
    }
    return true;
  }), [data, filters]);

  const onAdd = () => { setEditing(null); form.resetFields(); setOpen(true); };
  const onEdit = (r) => { setEditing(r); form.setFieldsValue({ ...r, date: r.date ? dayjs(r.date) : undefined }); setOpen(true); };
  const onDelete = (id) => { setData(data.filter(d => d.id !== id)); message.success('删除成功'); };

  const onNameChange = (name) => {
    const c = cats.find(x => x.name === name);
    if (c) form.setFieldsValue({ code: c.code });
  };

  const onSave = async () => {
    const values = await form.validateFields();
    values.date = values.date.format('YYYY-MM-DD');
    if (editing) {
      setData(data.map(d => d.id === editing.id ? { ...d, ...values } : d));
      message.success('修改成功');
    } else {
      setData([...data, { id: nextId(), ...values }]);
      message.success('新增成功');
    }
    setOpen(false);
  };

  return (
    <div>
      <PageHeader title="危废入库记录" desc="记录危险废物入库贮存情况。" />
      <div className="toolbar">
        <Space wrap>
          <RangePicker onChange={(v, s) => setFilters(f => ({ ...f, range: s[0] ? s : null }))} />
          <Select allowClear placeholder="危废名称" style={{ width: 140 }} options={cats.map(c => ({ label: c.name, value: c.name }))} onChange={v => setFilters(f => ({ ...f, name: v }))} />
        </Space>
        <Space>
          <Button onClick={() => exportCSV('危废入库记录', columns, filtered)}>导出</Button>
          <Button type="primary" onClick={onAdd}>新增</Button>
        </Space>
      </div>
      <Table rowKey="id" columns={columns} dataSource={filtered} pagination={{ pageSize: 20 }} size="middle" />
      <Modal title={editing ? '编辑入库记录' : '新增入库记录'} open={open} onOk={onSave} onCancel={() => setOpen(false)} destroyOnClose width={520}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="date" label="入库日期" rules={[{ required: true, message: '请选择日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="area" label="存放区域" rules={[{ required: true, message: '请输入存放区域' }]}>
                <Input placeholder="如：A区1号库" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="name" label="危废名称" rules={[{ required: true, message: '请选择危废名称' }]}>
                <Select placeholder="选择危废" options={cats.map(c => ({ label: c.name, value: c.name }))} onChange={onNameChange} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="code" label="危废代码">
                <Input className="readonly-code" readOnly placeholder="自动带出" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="amount" label="入库量(kg)" rules={[{ required: true, message: '请输入入库量' }]}>
                <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="handler" label="经办人"><Input /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="checker" label="核对人"><Input /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

// ============ 危废出库记录 ============
function OutPage() {
  const [data, setData] = useState(initialOut);
  const [cats] = useState(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState({});

  const columns = [
    { title: '序号', width: 70, render: (_, __, i) => i + 1 },
    { title: '出库日期', dataIndex: 'date' },
    { title: '危废名称', dataIndex: 'name' },
    { title: '危废代码', dataIndex: 'code' },
    { title: '出库量(kg)', dataIndex: 'amount', align: 'right' },
    { title: '转移联单号', dataIndex: 'orderNo' },
    { title: '运输单位', dataIndex: 'transport' },
    { title: '出库经办人', dataIndex: 'handler' },
    { title: '处置单位', dataIndex: 'dispose' },
    {
      title: '操作', width: 140, render: (_, record) => (
        <Space>
          <a onClick={() => onEdit(record)}>编辑</a>
          <Popconfirm title="确认删除该记录？" onConfirm={() => onDelete(record.id)}>
            <a style={{ color: '#ff4d4f' }}>删除</a>
          </Popconfirm>
        </Space>
      )
    },
  ];

  const filtered = useMemo(() => data.filter(r => {
    if (filters.name && r.name !== filters.name) return false;
    if (filters.dispose && !(r.dispose || '').includes(filters.dispose)) return false;
    if (filters.range && filters.range.length === 2) {
      if (r.date < filters.range[0] || r.date > filters.range[1]) return false;
    }
    return true;
  }), [data, filters]);

  const onAdd = () => { setEditing(null); form.resetFields(); setOpen(true); };
  const onEdit = (r) => { setEditing(r); form.setFieldsValue({ ...r, date: r.date ? dayjs(r.date) : undefined }); setOpen(true); };
  const onDelete = (id) => { setData(data.filter(d => d.id !== id)); message.success('删除成功'); };

  const onNameChange = (name) => {
    const c = cats.find(x => x.name === name);
    if (c) form.setFieldsValue({ code: c.code });
  };

  const onSave = async () => {
    const values = await form.validateFields();
    values.date = values.date.format('YYYY-MM-DD');
    if (editing) {
      setData(data.map(d => d.id === editing.id ? { ...d, ...values } : d));
      message.success('修改成功');
    } else {
      setData([...data, { id: nextId(), ...values }]);
      message.success('新增成功');
    }
    setOpen(false);
  };

  return (
    <div>
      <PageHeader title="危废出库记录" desc="记录危险废物出库转移处置情况。" />
      <div className="toolbar">
        <Space wrap>
          <RangePicker onChange={(v, s) => setFilters(f => ({ ...f, range: s[0] ? s : null }))} />
          <Select allowClear placeholder="危废名称" style={{ width: 140 }} options={cats.map(c => ({ label: c.name, value: c.name }))} onChange={v => setFilters(f => ({ ...f, name: v }))} />
          <Input allowClear placeholder="处置单位" style={{ width: 160 }} onChange={e => setFilters(f => ({ ...f, dispose: e.target.value }))} />
        </Space>
        <Space>
          <Button onClick={() => exportCSV('危废出库记录', columns, filtered)}>导出</Button>
          <Button type="primary" onClick={onAdd}>新增</Button>
        </Space>
      </div>
      <Table rowKey="id" columns={columns} dataSource={filtered} pagination={{ pageSize: 20 }} size="middle" scroll={{ x: 1100 }} />
      <Modal title={editing ? '编辑出库记录' : '新增出库记录'} open={open} onOk={onSave} onCancel={() => setOpen(false)} destroyOnClose width={560}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="date" label="出库日期" rules={[{ required: true, message: '请选择日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="orderNo" label="转移联单号"><Input placeholder="手工录入" /></Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="name" label="危废名称" rules={[{ required: true, message: '请选择危废名称' }]}>
                <Select placeholder="选择危废" options={cats.map(c => ({ label: c.name, value: c.name }))} onChange={onNameChange} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="code" label="危废代码">
                <Input className="readonly-code" readOnly placeholder="自动带出" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="amount" label="出库量(kg)" rules={[{ required: true, message: '请输入出库量' }]}>
                <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="transport" label="运输单位"><Input /></Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="handler" label="出库经办人"><Input /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="dispose" label="处置单位"><Input /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

// ============ 月度收支台账 ============
function LedgerPage() {
  const [gen] = useState(initialGen);
  const [out] = useState(initialOut);
  const [month, setMonth] = useState(dayjs('2026-05'));

  // 汇总逻辑：月末库存 = 期初累计 + 当月产生 - 当月转移
  const rows = useMemo(() => {
    const ym = month.format('YYYY-MM');
    const names = [...new Set([...gen.map(g => g.name), ...out.map(o => o.name)])];
    return names.map(name => {
      // 累计到期初（不含当月）
      let begin = 0;
      gen.forEach(g => { if (g.name === name && g.date < ym + '-01') begin += g.amount; });
      out.forEach(o => { if (o.name === name && o.date < ym + '-01') begin -= o.amount; });
      // 当月
      let prod = 0, trans = 0;
      gen.forEach(g => { if (g.name === name && g.date.startsWith(ym)) prod += g.amount; });
      out.forEach(o => { if (o.name === name && o.date.startsWith(ym)) trans += o.amount; });
      const end = begin + prod - trans;
      const cat = initialCategories.find(c => c.name === name);
      return {
        month: ym, name, code: cat ? cat.code : '',
        begin: begin.toFixed(2), prod: prod.toFixed(2), trans: trans.toFixed(2), end: end.toFixed(2)
      };
    });
  }, [gen, out, month]);

  const columns = [
    { title: '月份', dataIndex: 'month' },
    { title: '危废名称', dataIndex: 'name' },
    { title: '危废代码', dataIndex: 'code' },
    { title: '当月产生量(kg)', dataIndex: 'prod', align: 'right' },
    { title: '当月转移量(kg)', dataIndex: 'trans', align: 'right' },
    { title: '月末库存(kg)', dataIndex: 'end', align: 'right' },
  ];

  return (
    <div>
      <PageHeader title="月度收支台账" desc="按月份+危废名称自动汇总产生与转移数据，月末库存自动累计计算。" />
      <div className="toolbar">
        <Space>
          <span>选择月份：</span>
          <DatePicker picker="month" value={month} onChange={v => v && setMonth(v)} allowClear={false} />
        </Space>
        <Button onClick={() => exportCSV('月度危废收支台账-' + month.format('YYYY-MM'), columns, rows)}>导出</Button>
      </div>
      <Table rowKey="name" columns={columns} dataSource={rows} pagination={false} size="middle" />
      <div style={{ marginTop: 12, color: '#888', fontSize: 12 }}>
        说明：月末库存 = 期初库存 + 当月产生量 − 当月转移量（按危废名称逐月累计）
      </div>
    </div>
  );
}

// ============ 需求说明书 ============
function DocPage() {
  const cardStyle = { marginBottom: 16 };
  const thStyle = { background: '#fafafa', fontWeight: 600, padding: '8px 12px', textAlign: 'left', border: '1px solid #f0f0f0', whiteSpace: 'nowrap' };
  const tdStyle = { padding: '8px 12px', border: '1px solid #f0f0f0', verticalAlign: 'top' };
  const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 13 };
  const reqStyle = { background: '#fffbe6', border: '1px solid #ffe58f', padding: '8px 12px', borderRadius: 4, fontSize: 13, margin: '8px 0' };

  const FieldTable = ({ rows }) => (
    <table style={tableStyle}>
      <thead><tr><th style={thStyle}>字段</th><th style={thStyle}>类型</th><th style={thStyle}>必填</th><th style={thStyle}>校验</th><th style={thStyle}>说明</th></tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <td style={tdStyle}>{r[0]}</td><td style={tdStyle}>{r[1]}</td>
            <td style={tdStyle}>{r[2] ? <Tag color="red">是</Tag> : '否'}</td>
            <td style={tdStyle}>{r[3] || '-'}</td><td style={tdStyle}>{r[4] || ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <PageHeader title="危废记录管理模块 需求说明书" desc="所属系统：MES 系统 · 危化品处理子模块　|　版本 V1.0　|　编写日期 2026-08-26　|　状态：初稿" />

      <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>1. 概述</Title>}>
        <Paragraph><Text strong>1.1 项目背景</Text></Paragraph>
        <Paragraph style={{ fontSize: 13 }}>企业日常生产过程中会产生危险废物（危废），需对危废的产生、入库贮存、出库转移处置等环节进行台账记录，以满足内部管理及环保检查要求。目前以纸质 Excel 台账方式记录，存在填写不规范、汇总统计繁琐、数据查询困难等问题。本模块作为 MES 系统的一个子模块，将纸质台账数字化，提供危废记录的新增、编辑、删除、查看及导出功能，并自动汇总生成月度收支台账。</Paragraph>
        <Paragraph><Text strong>1.2 建设目标</Text></Paragraph>
        <ul style={{ fontSize: 13, paddingLeft: 20 }}>
          <li>将危废产生、入库、出库三类台账记录在线化</li>
          <li>提供基础数据（危废品类）维护能力，保证名称、代码一致性</li>
          <li>自动汇总生成月度收支台账，减少人工统计</li>
          <li>支持按台账格式导出 Excel，便于归档与环保检查</li>
        </ul>
        <Paragraph><Text strong>1.3 设计原则</Text></Paragraph>
        <ul style={{ fontSize: 13, paddingLeft: 20 }}>
          <li><Text strong>轻量化</Text>：聚焦记录的增删改查与导出，不涉及权限、审批流、预警、电子联单等复杂逻辑（由系统其他模块或线下处理）</li>
          <li><Text strong>数据一致</Text>：危废名称、代码统一由基础数据维护，录入时下拉联动带出，避免手工输入不一致</li>
          <li><Text strong>操作简便</Text>：列表即详情，弹窗表单录入，二次确认删除</li>
        </ul>
        <Alert type="warning" showIcon style={{ marginTop: 8 }} message={<><Text strong>1.4 范围说明（不包含）：</Text>行业合规校验与电子转移联单对接、角色权限管理、贮存时限/容量预警、签字栏（数字化后无需手写签字）</>} />
      </Card>

      <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>2. 模块结构</Title>}>
        <Paragraph style={{ fontSize: 13 }}>模块包含 5 个功能页面，左侧菜单组织如下：</Paragraph>
        <pre style={{ background: '#fafafa', padding: 12, borderRadius: 4, fontSize: 13, margin: 0 }}>{`危废管理
├── 危废品类维护      （基础数据，先行维护）
├── 危废产生记录      （手工录入）
├── 危废入库记录      （手工录入）
├── 危废出库记录      （手工录入）
└── 月度收支台账      （自动汇总，仅查看/导出）`}</pre>
        <div style={reqStyle}><Text strong>依赖关系：</Text>危废品类维护为其他记录表的数据源头；月度收支台账由产生记录与出库记录自动汇总，不可手工新增。</div>
      </Card>

      <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>3. 功能需求详述</Title>}>
        <Paragraph><Text strong>3.1 危废品类维护</Text>　<Text type="secondary">用途：维护危废物料名称、8位标准代码及默认包装方式，供各记录表单下拉联动，是数据源头。一个标准代码可对应多种物料，按物料逐条维护。</Text></Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>列表页：</Text>右上角「导出」「新增」；列：序号、危废名称、危废代码、默认包装方式、操作（编辑/删除）；每页 20 条。</Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>新增/编辑表单：</Text></Paragraph>
        <FieldTable rows={[
          ['危废名称（物料）','文本输入','是','不能为空','如：废机油、油污抹布、废油漆渣'],
          ['危废 8 位标准代码','下拉选择','是','不能为空','如：900-249-08；一个代码可对应多种物料'],
          ['默认包装方式','可输入下拉','否','-','如实填写：防渗塑料袋/专用危废周转箱/密封铁桶/防渗吨桶等；录入产生记录时默认带出'],
        ]} />
        <Paragraph style={{ fontSize: 13, marginTop: 8 }}><Text strong>操作：</Text>新增（弹窗保存刷新）、编辑（回填覆盖）、删除（二次确认）、导出（当前列表 Excel）。</Paragraph>
        <Divider style={{ margin: '12px 0' }} />

        <Paragraph><Text strong>3.2 危废产生记录</Text>　<Text type="secondary">用途：记录各工序危废产生情况。</Text></Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>列表页筛选：</Text>产生日期范围、危废名称（下拉）、产生工序（模糊）。列：序号、产生日期、危废名称、危废代码、产生量(kg)、产生工序、包装方式、操作工、环保管理员、操作。</Paragraph>
        <FieldTable rows={[
          ['产生日期','日期选择器','是','-','默认今天'],
          ['危废名称','下拉选择','是','-','选中后联动带出危废代码、包装方式'],
          ['危废代码','只读文本','-','-','自动带出，不可手改'],
          ['产生量(kg)','数值输入','是','≥0，保留2位小数',''],
          ['产生工序','文本输入','是','-','如：设备维护'],
          ['包装方式','可输入下拉','是','-','如实填写，默认带出品类的，可修改'],
          ['操作工','文本输入','否','-',''],
          ['环保管理员','文本输入','否','-','对应原纸质台账"签收"栏'],
        ]} />
        <Divider style={{ margin: '12px 0' }} />

        <Paragraph><Text strong>3.3 危废入库记录</Text>　<Text type="secondary">用途：记录危废入库贮存情况。</Text></Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>列表页筛选：</Text>入库日期范围、危废名称（下拉）。列：序号、入库日期、危废名称、危废代码、入库量(kg)、存放区域、经办人、核对人、操作。</Paragraph>
        <FieldTable rows={[
          ['入库日期','日期选择器','是','-','默认今天'],
          ['危废名称','下拉选择','是','-','联动带出危废代码'],
          ['危废代码','只读文本','-','-','自动带出'],
          ['入库量(kg)','数值输入','是','≥0，保留2位小数',''],
          ['存放区域','文本/下拉','是','-','如：A区1号库'],
          ['经办人','文本输入','否','-',''],
          ['核对人','文本输入','否','-',''],
        ]} />
        <Divider style={{ margin: '12px 0' }} />

        <Paragraph><Text strong>3.4 危废出库记录</Text>　<Text type="secondary">用途：记录危废出库转移处置情况。</Text></Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>列表页筛选：</Text>出库日期范围、危废名称（下拉）、处置单位（模糊）。列：序号、出库日期、危废名称、危废代码、出库量(kg)、转移联单号、运输单位、出库经办人、处置单位、操作。</Paragraph>
        <FieldTable rows={[
          ['出库日期','日期选择器','是','-','默认今天'],
          ['危废名称','下拉选择','是','-','联动带出危废代码'],
          ['危废代码','只读文本','-','-','自动带出'],
          ['出库量(kg)','数值输入','是','≥0，保留2位小数',''],
          ['转移联单号','文本输入','否','-','手工录入'],
          ['运输单位','文本输入','否','-',''],
          ['出库经办人','文本输入','否','-',''],
          ['处置单位','文本输入','否','-',''],
        ]} />
        <Divider style={{ margin: '12px 0' }} />

        <Paragraph><Text strong>3.5 月度收支台账</Text>　<Text type="secondary">用途：按月份+危废名称自动汇总产生与转移数据，计算月末库存，替代人工月度统计。<Text strong>不可手工新增</Text>。</Text></Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>页面：</Text>筛选选择月份（默认当月）；操作区「导出」；列：月份、危废名称、危废代码、当月产生量(kg)、当月转移量(kg)、月末库存(kg)；不分页。</Paragraph>
        <Paragraph style={{ fontSize: 13, marginBottom: 4 }}><Text strong>汇总逻辑：</Text></Paragraph>
        <ul style={{ fontSize: 13, paddingLeft: 20 }}>
          <li><Text strong>当月产生量</Text> = 该月"危废产生记录"按危废名称汇总求和</li>
          <li><Text strong>当月转移量</Text> = 该月"危废出库记录"按危废名称汇总求和</li>
          <li><Text strong>月末库存</Text> = 上月结转库存 + 当月产生量 − 当月转移量（按危废名称逐月累计）</li>
        </ul>
        <div style={reqStyle}>说明：月末库存采用逐月累计方式，即历史所有产生量减去历史所有转移量至所选月份月末的结余。<Text strong>业务已确认：产生的危废均需入库（产生即入库）</Text>，故以产生口径计算成立；入库记录仅作贮存过程记录，不参与库存计算口径。</div>
        <Paragraph style={{ fontSize: 13, marginTop: 8 }}><Text strong>导出：</Text>按所选月份导出 Excel，文件名含月份，表头与原纸质月度台账一致（去除签字栏）。</Paragraph>
      </Card>

      <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>4. 通用交互规则</Title>}>
        <table style={tableStyle}>
          <thead><tr><th style={thStyle}>场景</th><th style={thStyle}>规则</th></tr></thead>
          <tbody>
            {[['新增','弹窗/抽屉表单，必填校验，保存后刷新列表并提示成功'],
              ['编辑','点击行内"编辑"，回填数据，保存覆盖原记录'],
              ['删除','二次确认弹窗，确认后删除，避免误删'],
              ['查看','列表即详情，不单独做详情页（轻量化）'],
              ['导出','按当前筛选条件导出 Excel，表头与原纸质台账模板一致'],
              ['分页','列表默认每页 20 条，支持翻页'],
              ['危废名称联动','名称选自"危废品类维护"，选中后危废代码自动只读带出'],
              ['日期格式','统一 YYYY-MM-DD'],
              ['数值格式','重量类字段保留 2 位小数'],
            ].map((r, i) => <tr key={i}><td style={tdStyle}><Text strong>{r[0]}</Text></td><td style={tdStyle}>{r[1]}</td></tr>)}
          </tbody>
        </table>
      </Card>

      <Row gutter={16}>
        <Col span={12}>
          <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>5. 基础数据</Title>}>
            <Paragraph style={{ fontSize: 13 }}><Text strong>5.1 危废 8 位标准代码</Text>（一个代码可对应多种物料，实际以企业环评报告为准）：</Paragraph>
            <table style={tableStyle}>
              <thead><tr><th style={thStyle}>标准代码</th><th style={thStyle}>对应物料</th></tr></thead>
              <tbody>
                {[['900-249-08','废机油、废液压油、废齿轮油、废切削油（设备换油、机加工润滑）'],
                  ['900-210-08','油泥、油污抹布、油手套、含油棉纱'],
                  ['900-252-12','废油漆渣、废稀释剂、喷漆水帘渣、调漆废液'],
                  ['900-299-12','沾染油漆的废抹布、废过滤棉'],
                  ['900-041-49','废机油桶、废油漆桶、废切削液桶、废稀释剂桶（带残留危废的空桶）'],
                  ['900-047-49','沾染危废的废塑料、废包装物、废过滤材料'],
                  ['900-048-49','废活性炭（废气处理吸附油漆、有机废气）'],
                  ['336-100-34','废盐酸、废硫酸、除锈废酸液'],
                  ['336-101-35','废氢氧化钠、除油废碱液'],
                ].map((r,i)=>(
                  <tr key={i}><td style={tdStyle}><Text strong>{r[0]}</Text></td><td style={tdStyle}>{r[1]}</td></tr>
                ))}
              </tbody>
            </table>
            <Paragraph style={{ fontSize: 13, marginTop: 8 }}><Text strong>5.2 包装方式：</Text>如实填写，下拉提供常见方式（防渗塑料袋、专用危废周转箱、密封铁桶、防渗吨桶），支持自定义输入。</Paragraph>
          </Card>
        </Col>
        <Col span={12}>
          <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>6. 导出格式</Title>}>
            <Paragraph style={{ fontSize: 13 }}>各页面导出 Excel 表头与原纸质台账一致：</Paragraph>
            <ol style={{ fontSize: 13, paddingLeft: 20 }}>
              <li><Text strong>危废品类</Text>：序号、危废名称、危废代码、默认包装方式</li>
              <li><Text strong>危废产生记录</Text>：序号、产生日期、危废名称、危废代码、产生量(kg)、产生工序、包装方式、操作工、环保管理员</li>
              <li><Text strong>危废入库记录</Text>：序号、入库日期、危废名称、危废代码、入库量(kg)、存放区域、经办人、核对人</li>
              <li><Text strong>危废出库记录</Text>：序号、出库日期、危废名称、危废代码、出库量(kg)、转移联单号、运输单位、出库经办人、处置单位</li>
              <li><Text strong>月度收支台账</Text>：月份、危废名称、危废代码、当月产生量(kg)、当月转移量(kg)、月末库存(kg)</li>
            </ol>
            <div style={reqStyle}>原纸质台账中的"签字栏"在数字化后取消，导出文件不再包含。</div>
          </Card>
        </Col>
      </Row>

      <Card size="small" style={cardStyle} title={<Title level={4} style={{ margin: 0 }}>7. 数据项清单汇总</Title>}>
        <table style={tableStyle}>
          <thead><tr><th style={thStyle}>模块</th><th style={thStyle}>数据项（字段）</th></tr></thead>
          <tbody>
            {[['危废品类维护','危废名称、危废代码、默认包装方式'],
              ['危废产生记录','产生日期、危废名称、危废代码、产生量(kg)、产生工序、包装方式、操作工、环保管理员'],
              ['危废入库记录','入库日期、危废名称、危废代码、入库量(kg)、存放区域、经办人、核对人'],
              ['危废出库记录','出库日期、危废名称、危废代码、出库量(kg)、转移联单号、运输单位、出库经办人、处置单位'],
              ['月度收支台账','月份、危废名称、危废代码、当月产生量(kg)、当月转移量(kg)、月末库存(kg)'],
            ].map((r,i)=>(<tr key={i}><td style={tdStyle}><Text strong>{r[0]}</Text></td><td style={tdStyle}>{r[1]}</td></tr>))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ============ 主框架 ============
function App() {
  const [current, setCurrent] = useState('category');
  const pages = {
    doc: <DocPage />,
    category: <CategoryPage />,
    gen: <GenPage />,
    in: <InPage />,
    out: <OutPage />,
    ledger: <LedgerPage />,
  };
  const items = [
    { key: 'doc', label: '需求说明书' },
    { type: 'divider' },
    { key: 'category', label: '危废品类维护' },
    { key: 'gen', label: '危废产生记录' },
    { key: 'in', label: '危废入库记录' },
    { key: 'out', label: '危废出库记录' },
    { key: 'ledger', label: '月度收支台账' },
  ];
  return (
    <Layout style={{ height: '100vh' }}>
      <Sider width={220} style={{ background: '#001529' }}>
        <div className="layout-logo">危废记录管理</div>
        <Menu theme="dark" mode="inline" selectedKeys={[current]} items={items} onClick={e => setCurrent(e.key)} />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>MES · 危化品处理模块</span>
          <span style={{ marginLeft: 'auto', color: '#888', fontSize: 13 }}>原型演示</span>
        </Header>
        <Content style={{ margin: 16, padding: 24, background: '#fff', borderRadius: 8, overflow: 'auto' }}>
          {pages[current]}
        </Content>
      </Layout>
    </Layout>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
