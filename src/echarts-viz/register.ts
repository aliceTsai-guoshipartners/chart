import { PictorialBarChart, SankeyChart } from 'echarts/charts';
import { GraphicComponent } from 'echarts/components';
import * as echarts from 'echarts/core';

// Modules only the visual version needs; the shared EChart component registers the rest.
echarts.use([PictorialBarChart, SankeyChart, GraphicComponent]);
