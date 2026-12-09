'use client';
import {AgCharts} from 'ag-charts-react';
import {AgBarSeriesOptions} from 'ag-charts-community';
import {useColorScheme} from '@mui/material/styles';
import './agChartsModules';

export default function TrainingStatisticsGraph({data, title, xKey, xTitle, yKeys, yTitle, height}: {
    data: Record<string, string | number>[],
    title: string,
    xKey: string,
    xTitle: string,
    yKeys: string[],
    yTitle: string,
    height?: number,
}) {
    const {colorScheme} = useColorScheme();

    return (
        <AgCharts options={{
            data,
            theme: colorScheme === 'dark' ? 'ag-polychroma-dark' : 'ag-polychroma',
            title: {
                text: title,
            },
            series: yKeys.map((yKey): AgBarSeriesOptions => ({type: 'bar', xKey, yKey, stacked: yKeys.length > 1,})),
            axes: {
                x: {
                    type: 'category',
                    position: 'bottom',
                    title: {
                        text: xTitle,
                    },
                },
                y: {
                    type: 'number',
                    position: 'left',
                    title: {
                        text: yTitle,
                    },
                },
            },
            height,
        }}/>
    );
}
