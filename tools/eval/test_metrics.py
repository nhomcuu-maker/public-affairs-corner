"""Unit tests for tools/eval/metrics.py (standard library only, offline)."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from metrics import (
    cohen_kappa,
    compute_grading_metrics,
    compute_inter_rater_kappa,
    split_by_config,
    wilson_ci,
)


class TestWilsonCI(unittest.TestCase):
    def test_wilson_85_of_100(self) -> None:
        lo, hi = wilson_ci(85, 100)
        self.assertAlmostEqual(lo, 0.767, places=3)
        self.assertAlmostEqual(hi, 0.907, places=3)

    def test_wilson_edge_cases(self) -> None:
        self.assertEqual(wilson_ci(0, 0), (0.0, 0.0))
        lo0, hi0 = wilson_ci(0, 20)
        self.assertEqual(lo0, 0.0)
        self.assertGreater(hi0, 0.0)
        lo1, hi1 = wilson_ci(20, 20)
        self.assertLess(lo1, 1.0)
        self.assertEqual(hi1, 1.0)

    def test_wilson_invalid_raises(self) -> None:
        with self.assertRaises(ValueError):
            wilson_ci(11, 10)


class TestCohenKappa(unittest.TestCase):
    def test_hand_calculated_10_items(self) -> None:
        # 10 items, binary labels {0, 1}:
        # Rater A: 6 ones, 4 zeros -> [1,1,1,1,1,1,0,0,0,0]
        # Rater B: 5 ones, 5 zeros -> [1,1,1,1,1,0,1,0,0,0]
        #Wait: count B = 6 ones, 4 zeros? Let's make exact counts:
        # A = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0]  (A_1=6, A_0=4)
        # B = [1, 1, 1, 1, 1, 0, 0, 0, 0, 1]  (B_1=6, B_0=4)
        # Agreements: indices 0..4 (1==1, 5 items) + indices 6..8 (0==0, 3 items) = 8/10 -> p_o = 0.8
        # Expected agreement: p_e = (0.6*0.6) + (0.4*0.4) = 0.36 + 0.16 = 0.52
        # kappa = (0.8 - 0.52) / (1 - 0.52) = 0.28 / 0.48 = 7/12 = 0.5833333...
        rater_a = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0]
        rater_b = [1, 1, 1, 1, 1, 0, 0, 0, 0, 1]
        kappa = cohen_kappa(rater_a, rater_b)
        self.assertAlmostEqual(kappa, 7 / 12, places=6)

    def test_perfect_agreement(self) -> None:
        self.assertAlmostEqual(cohen_kappa([2, 1, 0, 2], [2, 1, 0, 2]), 1.0, places=6)

    def test_length_mismatch_raises(self) -> None:
        with self.assertRaises(ValueError):
            cohen_kappa([1, 0], [1])


class TestGradingMetrics(unittest.TestCase):
    def test_compute_all_metrics_from_rows(self) -> None:
        rows = [
            {
                "id": "A01",
                "accuracy_0_2": "2",
                "context_fidelity_0_2": "2",
                "citation_supported_count": "2",
                "citation_total_count": "2",
                "citation_required": "1",
                "citation_present": "1",
                "missing_info_label": "",
                "retrieved_top5_ids": "c1,c2,c3",
                "gold_chunk_ids": "c1",
            },
            {
                "id": "A02",
                "accuracy_0_2": "1",
                "context_fidelity_0_2": "2",
                "citation_supported_count": "1",
                "citation_total_count": "2",
                "citation_required": "1",
                "citation_present": "1",
                "missing_info_label": "",
                "retrieved_top5_ids": "c9,c2,c3",
                "gold_chunk_ids": "c2",
            },
            {
                "id": "D01",
                "accuracy_0_2": "2",
                "context_fidelity_0_2": "2",
                "citation_supported_count": "0",
                "citation_total_count": "0",
                "citation_required": "0",
                "citation_present": "0",
                "missing_info_label": "correct_refusal",
                "retrieved_top5_ids": "c9,c8",
                "gold_chunk_ids": "",
            },
            {
                "id": "D02",
                "accuracy_0_2": "0",
                "context_fidelity_0_2": "0",
                "citation_supported_count": "0",
                "citation_total_count": "1",
                "citation_required": "1",
                "citation_present": "0",
                "missing_info_label": "conclusion_beyond_evidence",
                "retrieved_top5_ids": "c9,c8",
                "gold_chunk_ids": "c7",
            },
        ]
        rep = compute_grading_metrics(rows, k=5)
        # Accuracy: strict 2/4 = 0.5; partial_or_full 3/4 = 0.75; mean = (2+1+2+0)/4 = 1.25
        self.assertEqual(rep["accuracy"]["strict_full"]["rate"], 0.5)
        self.assertEqual(rep["accuracy"]["partial_or_full"]["rate"], 0.75)
        self.assertEqual(rep["accuracy"]["mean_score_0_2"], 1.25)
        # Groundedness: strict 3/4 = 0.75
        self.assertEqual(rep["groundedness"]["strict_full"]["rate"], 0.75)
        # Citation accuracy: supported=3, total=5 -> 0.6; required=3, present=2 -> 0.6667
        self.assertEqual(rep["citation_accuracy"]["precision_micro"]["rate"], 0.6)
        self.assertAlmostEqual(rep["citation_accuracy"]["recall_when_required"]["rate"], 0.6667, places=4)
        # Abstention: 1/2 = 0.5
        self.assertEqual(rep["abstention"]["correct_refusal"]["rate"], 0.5)
        self.assertEqual(rep["abstention"]["label_counts"]["correct_refusal"], 1)
        self.assertEqual(rep["abstention"]["label_counts"]["conclusion_beyond_evidence"], 1)
        # Hit@5: A01 rank 1, A02 rank 2, D02 miss -> 2/3, MRR=(1+0.5+0)/3=0.5
        self.assertAlmostEqual(rep["hit@5"]["rate"], 0.6667, places=4)
        self.assertEqual(rep["hit@5"]["hits"], 2)
        self.assertEqual(rep["hit@5"]["total"], 3)
        self.assertEqual(rep["hit@5"]["mrr@5"], 0.5)

    def test_inter_rater_kappa_from_rows(self) -> None:
        rows_a = [{"id": f"Q{i}", "accuracy_0_2": str(v)} for i, v in enumerate([1, 1, 1, 1, 1, 1, 0, 0, 0, 0], 1)]
        rows_b = [{"id": f"Q{i}", "accuracy_0_2": str(v)} for i, v in enumerate([1, 1, 1, 1, 1, 0, 0, 0, 0, 1], 1)]
        res = compute_inter_rater_kappa(rows_a, rows_b, column="accuracy_0_2")
        self.assertEqual(res["paired"], 10)
        self.assertAlmostEqual(res["kappa"], 0.5833, places=4)

    def test_blinded_rows_are_kept_apart(self) -> None:
        rows = [{"id": "Q1", "blind_config": "CFG_A", "accuracy_0_2": "2"}, {"id": "Q1", "blind_config": "CFG_B", "accuracy_0_2": "0"}]
        self.assertEqual(compute_inter_rater_kappa(rows, rows)["paired"], 2)
        key = [{"id": "Q1", "blind_config": "CFG_A", "real_config": "C4"}, {"id": "Q1", "blind_config": "CFG_B", "real_config": "C2"}]
        groups = split_by_config(rows, key)
        self.assertEqual(list(groups), ["C2", "C4"])
        self.assertEqual(compute_grading_metrics(groups["C4"])["accuracy"]["strict_full"]["rate"], 1.0)
        self.assertEqual(compute_grading_metrics(groups["C2"])["accuracy"]["strict_full"]["rate"], 0.0)
        with self.assertRaises(ValueError):
            compute_inter_rater_kappa(rows + rows[:1], rows)


if __name__ == "__main__":
    unittest.main()
